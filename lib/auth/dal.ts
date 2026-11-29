import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { db } from "@/lib/prisma";
import { getSessionPayload } from "@/lib/session";
import { can, type Permission } from "@/lib/auth/permissions";
import type { User } from "@/generated/prisma/client";

// Memoized per request — several Server Components on the same page can
// each call getCurrentUser() without triggering duplicate DB round-trips.
//
// Deliberately re-reads the user row from the DB on every request rather
// than trusting the JWT payload's claims (mirrors the original Express
// tokenRequired middleware) — a role change or account deletion takes
// effect immediately instead of waiting for the session to expire.
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const payload = await getSessionPayload();
  if (!payload) return null;
  return db.user.findUnique({ where: { id: payload.userId } });
});

export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

// Every role-gated page and action calls this with the permission it needs;
// what each role holds is defined once, in lib/auth/permissions.ts.
export async function requirePermission(permission: Permission): Promise<User> {
  const user = await requireUser();
  if (!can(user, permission)) redirect("/dashboard");
  return user;
}

// Forum threads belong to a semester; moderators can read every semester.
export function canAccessSemester(user: User, semester: string): boolean {
  return can(user, "content.moderate") || user.semester === semester;
}
