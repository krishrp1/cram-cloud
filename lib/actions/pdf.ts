"use server";

import path from "path";
import { randomBytes } from "crypto";
import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/dal";
import { db } from "@/lib/prisma";
import { createPdfUploadUrl, deletePdf, inspectPdf, MAX_PDF_BYTES } from "@/lib/storage";
import { parseId } from "@/lib/parseId";
import { checkRateLimit } from "@/lib/rate-limit";
import { logAdminAction } from "@/lib/audit";
import { uploadPdfSchema } from "@/lib/validations/pdf";
import { Prisma } from "@/generated/prisma/client";
import type { ActionState } from "@/lib/action-state";

const PDF_MAGIC = Buffer.from("%PDF-");
// Keys this app issues: a sanitised base name, a timestamp and a random tag.
const KEY_RE = /^[A-Za-z0-9_.-]{1,200}\.pdf$/;

type NoteFields = { title: string; branch: string; semester: string };

export type StartUploadState =
  | { status: "error"; message: string }
  | { status: "ready"; key: string; uploadUrl: string };

function storageKey(fileName: string) {
  const base = path.basename(fileName, path.extname(fileName)).replace(/[^A-Za-z0-9_.-]/g, "_").slice(0, 120) || "notes";
  return `${base}_${Math.floor(Date.now() / 1000)}_${randomBytes(4).toString("hex")}.pdf`;
}

// Step 1 of an upload: check the admin and the note's details, then hand
// back a one-off URL the browser uploads the file to directly.
export async function startPdfUploadAction(
  fields: NoteFields,
  file: { name: string; size: number },
): Promise<StartUploadState> {
  const admin = await requirePermission("notes.upload");

  if (!(await checkRateLimit(`upload:${admin.id}`, 20, 60 * 60 * 1000))) {
    return { status: "error", message: "Too many uploads. Try again in an hour." };
  }

  const parsed = uploadPdfSchema.safeParse(fields);
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Check the note's details" };
  }
  if (typeof file?.name !== "string" || path.extname(file.name).toLowerCase() !== ".pdf") {
    return { status: "error", message: "Choose a PDF file" };
  }
  if (!Number.isFinite(file.size) || file.size <= 0) return { status: "error", message: "That file is empty" };
  if (file.size > MAX_PDF_BYTES) return { status: "error", message: "PDFs can be up to 50 MB" };

  const key = storageKey(file.name);
  try {
    return { status: "ready", key, uploadUrl: await createPdfUploadUrl(key) };
  } catch (err) {
    console.error("Failed to create signed upload URL", err);
    return { status: "error", message: "Storage is unavailable. Try again shortly." };
  }
}

// Step 2: once the browser has uploaded, confirm the stored object really
// is a PDF within the size limit, then record the note.
export async function finishPdfUploadAction(key: string, fields: NoteFields): Promise<ActionState> {
  const admin = await requirePermission("notes.upload");

  if (typeof key !== "string" || !KEY_RE.test(key)) return { status: "error", message: "Upload not found" };
  const parsed = uploadPdfSchema.safeParse(fields);
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Check the note's details" };
  }
  const { title, branch, semester } = parsed.data;

  if (await db.pdf.findFirst({ where: { filename: key } })) return { status: "error", message: "Already uploaded" };

  const stored = await inspectPdf(key);
  if (!stored) return { status: "error", message: "Upload not found. Try again." };
  if (!stored.head.equals(PDF_MAGIC) || stored.size > MAX_PDF_BYTES) {
    await deletePdf(key).catch((err) => console.error("Failed to remove rejected upload", key, err));
    return { status: "error", message: stored.size > MAX_PDF_BYTES ? "PDFs can be up to 50 MB" : "That file isn't a valid PDF" };
  }

  const created = await db.pdf.create({
    data: { title, filename: key, branch, semester, uploadedBy: admin.id, fileUrl: "" },
  });
  await db.pdf.update({ where: { id: created.id }, data: { fileUrl: `/api/pdf/${created.id}/file` } });

  logAdminAction(admin, "pdf.upload", created.id, title);
  revalidatePath("/admin");
  revalidatePath(`/dashboard/${branch}/${encodeURIComponent(semester)}`);
  return { status: "success" };
}

// Removes the note with its comments. The database rows go first, in one
// transaction; the stored file is removed only after they are gone, so a
// failure never leaves a note listed whose file has already been deleted.
export async function deletePdfAction(rawId: string): Promise<ActionState> {
  const admin = await requirePermission("notes.delete");

  const id = parseId(rawId);
  if (id === null) return { status: "error", message: "Not found" };

  const pdf = await db.pdf.findUnique({ where: { id } });
  if (!pdf) return { status: "error", message: "Not found" };

  try {
    await db.$transaction([db.comment.deleteMany({ where: { pdfId: id } }), db.pdf.delete({ where: { id } })]);
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2025") {
      return { status: "error", message: "Already deleted" };
    }
    throw err;
  }

  // An orphaned object costs storage, not correctness; log it and move on.
  await deletePdf(pdf.filename).catch((err) => console.error("Failed to delete storage object for pdf", pdf.id, err));

  logAdminAction(admin, "pdf.delete", pdf.id, pdf.title);
  revalidatePath("/admin");
  revalidatePath(`/dashboard/${pdf.branch}/${encodeURIComponent(pdf.semester)}`);
  return { status: "success" };
}
