"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/dal";
import { ROLES, type Role } from "@/lib/auth/permissions";
import { db } from "@/lib/prisma";
import { parseId } from "@/lib/parseId";
import { logAdminAction } from "@/lib/audit";
import { Prisma } from "@/generated/prisma/client";
import type { ActionState } from "@/lib/action-state";

// Removes the account and everything it posted (comments, threads, and every
// reply under those threads, other people's included: the confirm says so),
// in one transaction so a failure part-way leaves nothing half-deleted. Notes are the exception: they belong to the
// course, not the uploader, so an account that uploaded notes is kept until
// those notes are deleted on purpose.
export async function deleteUserAction(rawId: string): Promise<ActionState> {
  const admin = await requirePermission("users.manage");

  const id = parseId(rawId);
  if (id === null) return { status: "error", message: "Not found" };
  // Also what keeps at least one admin: an admin can't remove themselves,
  // so whoever is acting stays.
  if (id === admin.id) return { status: "error", message: "You can't delete your own account" };

  const target = await db.user.findUnique({ where: { id }, include: { _count: { select: { pdfs: true } } } });
  if (!target) return { status: "error", message: "Not found" };
  if (target._count.pdfs > 0) {
    return { status: "error", message: `${target.email} uploaded ${target._count.pdfs} note(s). Delete those notes first.` };
  }

  try {
    await db.$transaction([
      db.comment.deleteMany({ where: { userId: id } }),
      db.forumReply.deleteMany({ where: { userId: id } }),
      db.forumThread.deleteMany({ where: { userId: id } }),
      db.user.delete({ where: { id } }),
    ]);
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2025") {
      return { status: "error", message: "Already deleted" };
    }
    throw err;
  }

  logAdminAction(admin, "user.delete", target.id, target.email);
  revalidatePath("/admin");
  return { status: "success" };
}

export async function setUserRoleAction(rawId: string, rawRole: string): Promise<ActionState> {
  const admin = await requirePermission("users.manage");

  const id = parseId(rawId);
  if (id === null) return { status: "error", message: "Not found" };
  if (!ROLES.includes(rawRole as Role)) return { status: "error", message: "Unknown role" };
  const role = rawRole as Role;
  // Changing your own role is blocked, so the acting admin always remains
  // an admin and the last admin can never demote themselves out.
  if (id === admin.id) return { status: "error", message: "You can't change your own role" };

  const target = await db.user.findUnique({ where: { id } });
  if (!target) return { status: "error", message: "Not found" };
  if (target.role === role) return { status: "success" };

  await db.user.update({ where: { id }, data: { role } });

  logAdminAction(admin, "user.role", target.id, `${target.email}: ${target.role} -> ${role}`);
  revalidatePath("/admin");
  return { status: "success" };
}
