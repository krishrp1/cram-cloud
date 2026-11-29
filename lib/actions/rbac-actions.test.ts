import { describe, it, expect, vi, beforeEach } from "vitest";

// Server actions for the new RBAC paths: role changes, account and comment
// deletion, and the two-step upload. Prisma, storage and the session are
// mocked; lib/auth/permissions is real, so these also exercise the matrix.
const mockDb = {
  user: { findUnique: vi.fn(), update: vi.fn(), delete: vi.fn() },
  comment: { findUnique: vi.fn(), delete: vi.fn(), deleteMany: vi.fn() },
  forumReply: { deleteMany: vi.fn() },
  forumThread: { deleteMany: vi.fn() },
  pdf: { findFirst: vi.fn(), findUnique: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
  $transaction: vi.fn(async (ops: unknown[]) => ops),
};
const storage = {
  createPdfUploadUrl: vi.fn(async () => "https://storage.test/upload?token=t"),
  inspectPdf: vi.fn(),
  deletePdf: vi.fn(async () => {}),
  MAX_PDF_BYTES: 50 * 1024 * 1024,
};

let currentUser: { id: number; role: "student" | "admin"; email: string; semester: string } | null = null;
const redirect = vi.fn(() => {
  throw new Error("NEXT_REDIRECT");
});

vi.mock("@/lib/prisma", () => ({ db: mockDb }));
vi.mock("@/lib/storage", () => storage);
vi.mock("@/lib/audit", () => ({ logAdminAction: vi.fn() }));
vi.mock("@/lib/rate-limit", () => ({ checkRateLimit: vi.fn(async () => true) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("@/lib/session", () => ({ getSessionPayload: vi.fn(async () => (currentUser ? { userId: currentUser.id } : null)) }));

const { setUserRoleAction, deleteUserAction } = await import("@/lib/actions/users");
const { deleteCommentAction } = await import("@/lib/actions/comments");
const { startPdfUploadAction, finishPdfUploadAction, deletePdfAction } = await import("@/lib/actions/pdf");

const ADMIN = { id: 1, role: "admin" as const, email: "a.cs24@bmsce.ac.in", semester: "Semester 3" };
const STUDENT = { id: 2, role: "student" as const, email: "s.cs24@bmsce.ac.in", semester: "Semester 3" };
const FIELDS = { title: "DSA notes", branch: "cse-core", semester: "Semester 3" };

function signIn(user: typeof ADMIN | typeof STUDENT) {
  currentUser = user;
  // requireUser re-reads the session user by id; everything else is per test
  mockDb.user.findUnique.mockImplementation(async ({ where }: { where: { id: number } }) =>
    where.id === user.id ? user : null,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mockDb.$transaction.mockImplementation(async (ops: unknown[]) => ops);
});

describe("setUserRoleAction", () => {
  it("is refused to students (redirected away)", async () => {
    signIn(STUDENT);
    await expect(setUserRoleAction("1", "student")).rejects.toThrow("NEXT_REDIRECT");
    expect(mockDb.user.update).not.toHaveBeenCalled();
  });

  it("won't let an admin change their own role", async () => {
    signIn(ADMIN);
    const result = await setUserRoleAction(String(ADMIN.id), "student");
    expect(result).toEqual({ status: "error", message: "You can't change your own role" });
    expect(mockDb.user.update).not.toHaveBeenCalled();
  });

  it("rejects a role that doesn't exist", async () => {
    signIn(ADMIN);
    const result = await setUserRoleAction("2", "superuser");
    expect(result.status).toBe("error");
    expect(mockDb.user.update).not.toHaveBeenCalled();
  });

  it("promotes another user", async () => {
    signIn(ADMIN);
    mockDb.user.findUnique.mockImplementation(async ({ where }: { where: { id: number } }) =>
      where.id === ADMIN.id ? ADMIN : STUDENT,
    );
    const result = await setUserRoleAction(String(STUDENT.id), "admin");
    expect(result.status).toBe("success");
    expect(mockDb.user.update).toHaveBeenCalledWith({ where: { id: STUDENT.id }, data: { role: "admin" } });
  });
});

describe("deleteUserAction", () => {
  it("keeps an account that uploaded notes", async () => {
    signIn(ADMIN);
    mockDb.user.findUnique.mockImplementation(async ({ where }: { where: { id: number } }) =>
      where.id === ADMIN.id ? ADMIN : { ...STUDENT, _count: { pdfs: 2 } },
    );
    const result = await deleteUserAction(String(STUDENT.id));
    expect(result.status).toBe("error");
    expect(mockDb.$transaction).not.toHaveBeenCalled();
  });

  it("removes the account and its posts in one transaction", async () => {
    signIn(ADMIN);
    mockDb.user.findUnique.mockImplementation(async ({ where }: { where: { id: number } }) =>
      where.id === ADMIN.id ? ADMIN : { ...STUDENT, _count: { pdfs: 0 } },
    );
    const result = await deleteUserAction(String(STUDENT.id));
    expect(result.status).toBe("success");
    expect(mockDb.$transaction).toHaveBeenCalledTimes(1);
    expect(mockDb.comment.deleteMany).toHaveBeenCalledWith({ where: { userId: STUDENT.id } });
    expect(mockDb.forumThread.deleteMany).toHaveBeenCalledWith({ where: { userId: STUDENT.id } });
    expect(mockDb.user.delete).toHaveBeenCalledWith({ where: { id: STUDENT.id } });
  });
});

describe("deleteCommentAction", () => {
  const comment = { id: 5, userId: ADMIN.id, pdfId: 9, pdf: { branch: "cse-core", semester: "Semester 3" } };

  it("stops a student deleting someone else's comment", async () => {
    signIn(STUDENT);
    mockDb.comment.findUnique.mockResolvedValue(comment);
    expect(await deleteCommentAction("5")).toEqual({ status: "error", message: "Not allowed" });
    expect(mockDb.comment.delete).not.toHaveBeenCalled();
  });

  it("lets an admin remove any comment", async () => {
    signIn(ADMIN);
    mockDb.comment.findUnique.mockResolvedValue({ ...comment, userId: STUDENT.id });
    expect((await deleteCommentAction("5")).status).toBe("success");
  });
});

describe("PDF upload", () => {
  it("refuses students before issuing an upload URL", async () => {
    signIn(STUDENT);
    await expect(startPdfUploadAction(FIELDS, { name: "a.pdf", size: 10 })).rejects.toThrow("NEXT_REDIRECT");
    expect(storage.createPdfUploadUrl).not.toHaveBeenCalled();
  });

  it("rejects files over 50 MB before upload", async () => {
    signIn(ADMIN);
    const result = await startPdfUploadAction(FIELDS, { name: "a.pdf", size: 51 * 1024 * 1024 });
    expect(result.status).toBe("error");
    expect(storage.createPdfUploadUrl).not.toHaveBeenCalled();
  });

  it("issues a sanitised, unique key", async () => {
    signIn(ADMIN);
    const result = await startPdfUploadAction(FIELDS, { name: "../My Notes!.pdf", size: 10 });
    expect(result.status).toBe("ready");
    if (result.status === "ready") expect(result.key).toMatch(/^My_Notes__\d+_[0-9a-f]{8}\.pdf$/);
  });

  it("rejects a key the app could not have issued", async () => {
    signIn(ADMIN);
    expect((await finishPdfUploadAction("../other/secret.pdf", FIELDS)).status).toBe("error");
    expect(storage.inspectPdf).not.toHaveBeenCalled();
  });

  it("removes a stored file that isn't a PDF", async () => {
    signIn(ADMIN);
    mockDb.pdf.findFirst.mockResolvedValue(null);
    storage.inspectPdf.mockResolvedValue({ head: Buffer.from("<html"), size: 100 });
    const result = await finishPdfUploadAction("notes_1_abcdef12.pdf", FIELDS);
    expect(result).toEqual({ status: "error", message: "That file isn't a valid PDF" });
    expect(storage.deletePdf).toHaveBeenCalledWith("notes_1_abcdef12.pdf");
    expect(mockDb.pdf.create).not.toHaveBeenCalled();
  });

  it("records a valid PDF", async () => {
    signIn(ADMIN);
    mockDb.pdf.findFirst.mockResolvedValue(null);
    storage.inspectPdf.mockResolvedValue({ head: Buffer.from("%PDF-"), size: 1000 });
    mockDb.pdf.create.mockResolvedValue({ id: 7 });
    expect((await finishPdfUploadAction("notes_1_abcdef12.pdf", FIELDS)).status).toBe("success");
    expect(mockDb.pdf.update).toHaveBeenCalledWith({ where: { id: 7 }, data: { fileUrl: "/api/pdf/7/file" } });
  });
});

describe("deletePdfAction", () => {
  it("deletes the rows before the stored file", async () => {
    signIn(ADMIN);
    mockDb.pdf.findUnique.mockResolvedValue({ id: 7, filename: "k.pdf", title: "t", branch: "cse-core", semester: "Semester 3" });
    const order: string[] = [];
    mockDb.$transaction.mockImplementation(async (ops: unknown[]) => {
      order.push("db");
      return ops;
    });
    storage.deletePdf.mockImplementation(async () => {
      order.push("storage");
    });
    expect((await deletePdfAction("7")).status).toBe("success");
    expect(order).toEqual(["db", "storage"]);
  });

  it("keeps the stored file when the database delete fails", async () => {
    signIn(ADMIN);
    mockDb.pdf.findUnique.mockResolvedValue({ id: 7, filename: "k.pdf", title: "t", branch: "cse-core", semester: "Semester 3" });
    mockDb.$transaction.mockRejectedValue(new Error("db down"));
    await expect(deletePdfAction("7")).rejects.toThrow("db down");
    expect(storage.deletePdf).not.toHaveBeenCalled();
  });
});
