import { requirePermission } from "@/lib/auth/dal";
import { listAllPdfs } from "@/lib/data/pdfs";
import { listAllUsers } from "@/lib/data/users";
import { AdminTabs } from "@/components/admin/admin-tabs";

export const metadata = { title: "Admin — Cram Cloud" };

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; pdfsPage?: string; usersPage?: string }>;
}) {
  const admin = await requirePermission("admin.access");
  const { tab, pdfsPage, usersPage } = await searchParams;

  const [pdfResult, userResult] = await Promise.all([
    listAllPdfs(parseInt(pdfsPage ?? "1", 10) || 1, 20),
    listAllUsers(parseInt(usersPage ?? "1", 10) || 1, 20),
  ]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="font-heading text-3xl font-semibold">Admin</h1>
        <p className="text-muted-foreground mt-1">Upload notes, remove notes and manage who can do what.</p>
      </div>
      <AdminTabs
        tab={tab === "pdfs" || tab === "users" ? tab : "upload"}
        pdfResult={pdfResult}
        userResult={userResult}
        currentUserId={admin.id}
      />
    </div>
  );
}
