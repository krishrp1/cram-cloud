"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/dal";
import { canModify } from "@/lib/auth/permissions";
import { db } from "@/lib/prisma";
import { parseId } from "@/lib/parseId";
import { checkRateLimit } from "@/lib/rate-limit";
import { commentSchema } from "@/lib/validations/comment";
import { Prisma } from "@/generated/prisma/client";
import type { ActionState } from "@/lib/action-state";

export async function postCommentAction(rawPdfId: string, _prevState: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();

  if (!(await checkRateLimit(`comment:${user.id}`, 30, 60 * 1000))) {
    return { status: "error", message: "Too many requests, please slow down" };
  }

  const pdfId = parseId(rawPdfId);
  if (pdfId === null) return { status: "error", message: "Not found" };

  // Notes are open-browse — any authenticated user who can view a pdf can
  // comment on it, so the only gate here is that the pdf exists.
  const pdf = await db.pdf.findUnique({ where: { id: pdfId } });
  if (!pdf) {
    return { status: "error", message: "Not found" };
  }

  const parsed = commentSchema.safeParse({ text: formData.get("text") });
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  await db.comment.create({
    data: { pdfId, userId: user.id, text: parsed.data.text },
  });

  revalidatePath(`/dashboard/${pdf.branch}/${encodeURIComponent(pdf.semester)}/${pdfId}`);
  return { status: "success" };
}

// The comment's author, or a moderator.
export async function deleteCommentAction(rawId: string): Promise<ActionState> {
  const user = await requireUser();

  const id = parseId(rawId);
  if (id === null) return { status: "error", message: "Not found" };
  const comment = await db.comment.findUnique({ where: { id }, include: { pdf: true } });
  if (!comment) return { status: "error", message: "Not found" };
  if (!canModify(user, comment.userId)) return { status: "error", message: "Not allowed" };

  try {
    await db.comment.delete({ where: { id } });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2025") {
      return { status: "error", message: "Already deleted" };
    }
    throw err;
  }

  revalidatePath(`/dashboard/${comment.pdf.branch}/${encodeURIComponent(comment.pdf.semester)}/${comment.pdfId}`);
  return { status: "success" };
}
