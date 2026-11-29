import { describe, it, expect } from "vitest";
import { can, canModify, type Permission } from "@/lib/auth/permissions";

const STUDENT = { id: 1, role: "student" as const };
const ADMIN = { id: 2, role: "admin" as const };
const ALL: Permission[] = ["admin.access", "notes.upload", "notes.delete", "content.moderate", "users.manage"];

describe("role permissions", () => {
  it("gives students none of the gated permissions", () => {
    for (const p of ALL) expect(can(STUDENT, p)).toBe(false);
  });

  it("gives admins every gated permission", () => {
    for (const p of ALL) expect(can(ADMIN, p)).toBe(true);
  });

  it("denies an unknown role rather than throwing", () => {
    expect(can({ role: "owner" as never }, "admin.access")).toBe(false);
  });
});

describe("canModify", () => {
  it("lets an author change their own post", () => {
    expect(canModify(STUDENT, STUDENT.id)).toBe(true);
  });

  it("stops a student changing someone else's post", () => {
    expect(canModify(STUDENT, 99)).toBe(false);
  });

  it("lets a moderator change anyone's post", () => {
    expect(canModify(ADMIN, 99)).toBe(true);
  });
});
