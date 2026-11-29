import Link from "next/link";
import { ChevronLeft, ChevronRight, MessageCircle, MessageSquare, User } from "lucide-react";
import { requireUser } from "@/lib/auth/dal";
import { listThreadsForUser } from "@/lib/data/forum";
import { NewThreadToggle } from "@/components/forum/new-thread-toggle";

export const metadata = { title: "Forum — Cram Cloud" };

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export default async function ForumPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const user = await requireUser();
  const { page } = await searchParams;
  const currentPage = Math.max(parseInt(page ?? "1", 10) || 1, 1);

  const { threads, pages, currentPage: safePage } = await listThreadsForUser(user, currentPage, 10);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <NewThreadToggle>
        <div>
          <h1 className="font-heading text-3xl font-semibold">{user.semester} forum</h1>
          <p className="text-muted-foreground mt-1">Questions and tips from your batch.</p>
        </div>
      </NewThreadToggle>

      {threads.length === 0 ? (
        <div className="rounded-xl border border-dashed p-8 text-center">
          <MessageCircle className="text-muted-foreground mx-auto mb-2 size-6" aria-hidden />
          <p className="font-medium">No threads in {user.semester} yet</p>
          <p className="text-muted-foreground mt-1 text-sm">Ask about an exam, a lab or a hard topic. Your batch will see it here.</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {threads.map((t) => (
            <li key={t.id}>
              <Link
                href={`/forum/${t.id}`}
                className="bg-card ring-foreground/10 hover:ring-cta/40 block rounded-xl p-4 ring-1 transition-all hover:-translate-y-px hover:shadow-sm"
              >
                <h2 className="mb-1 text-base font-semibold break-words">{t.title}</h2>
                <p className="text-muted-foreground mb-3 line-clamp-2 text-sm">{t.content}</p>
                <div className="text-muted-foreground flex flex-wrap items-center gap-4 text-xs">
                  <span className="inline-flex items-center gap-1">
                    <User className="size-3.5" aria-hidden />
                    {t.userName}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MessageSquare className="size-3.5" aria-hidden />
                    {t.replyCount} {t.replyCount === 1 ? "reply" : "replies"}
                  </span>
                  <span>{formatDate(t.createdAt)}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {pages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3">
          {safePage > 1 && (
            <Link
              href={`/forum?page=${safePage - 1}`}
              className="hover:bg-accent inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-sm transition-colors"
            >
              <ChevronLeft className="size-4" aria-hidden />
              Prev
            </Link>
          )}
          <span className="text-muted-foreground text-sm">
            Page {safePage} of {pages}
          </span>
          {safePage < pages && (
            <Link
              href={`/forum?page=${safePage + 1}`}
              className="hover:bg-accent inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-sm transition-colors"
            >
              Next
              <ChevronRight className="size-4" aria-hidden />
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
