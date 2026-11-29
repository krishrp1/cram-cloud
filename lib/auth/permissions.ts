// The one place that says what each role may do. Every server check and
// every role-dependent piece of UI goes through can() / canModify(), so a
// role's powers change here and nowhere else. Pure (no DB, no server-only)
// so client components can use it to decide what to show; the server
// actions still re-check, so hiding a button is never the only guard.

export type Role = "student" | "admin";

export type Permission =
  | "admin.access" // open the admin panel
  | "notes.upload"
  | "notes.delete"
  | "content.moderate" // remove anyone's comments, threads and replies; read every semester's forum
  | "users.manage"; // change roles, delete accounts

const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  // Students can read notes and post their own comments, threads and
  // replies; that needs a session, not a permission.
  student: [],
  admin: ["admin.access", "notes.upload", "notes.delete", "content.moderate", "users.manage"],
};

type Actor = { id: number; role: Role };

export function can(actor: Pick<Actor, "role">, permission: Permission): boolean {
  return ROLE_PERMISSIONS[actor.role]?.includes(permission) ?? false;
}

// Deleting a comment, thread or reply: its author, or a moderator.
export function canModify(actor: Actor, ownerId: number): boolean {
  return actor.id === ownerId || can(actor, "content.moderate");
}

export const ROLES: readonly Role[] = ["student", "admin"];
