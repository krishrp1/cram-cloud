import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, User } from "lucide-react";
import { requireUser } from "@/lib/auth/dal";
import { canModify } from "@/lib/auth/permissions";
import { getThreadForUser } from "@/lib/data/forum";
import { DeleteThreadButton } from "@/components/forum/delete-thread-button";
import { ReplyItem } from "@/components/forum/reply-item";
import { ReplyForm } from "@/components/forum/reply-form";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export default async function ThreadDetailPage({ params }: { params: Promise<{ threadId: string }> }) {
  const { threadId } = await params;
  const user = await requireUser();
  const result = await getThreadForUser(threadId, user);
  if (!result) notFound();
  const { thread, replies } = result;

  const canDeleteThread = canModify(user, thread.userId);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <Link href="/forum" className="text-muted-foreground hover:text-foreground mb-4 -ml-1 inline-flex min-h-8 items-center gap-1 text-sm transition-colors">
        <ChevronLeft className="size-4" aria-hidden />
        Back to forum
      </Link>

      <div className="bg-card ring-foreground/10 mb-5 rounded-xl p-5 ring-1">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-heading text-xl font-semibold">{thread.title}</h1>
          {canDeleteThread && <DeleteThreadButton threadId={thread.id} />}
        </div>
        <div className="text-muted-foreground mb-4 flex flex-wrap items-center gap-4 text-sm">
          <span className="inline-flex items-center gap-1">
            <User className="size-3.5" aria-hidden />
            {thread.userName}
          </span>
          <span>{formatDate(thread.createdAt)}</span>
        </div>
        <div className="text-sm leading-relaxed whitespace-pre-wrap break-words">{thread.content}</div>
      </div>

      <div>
        <h2 className="mb-4 text-sm font-semibold">
          Replies <span className="text-muted-foreground font-normal tabular-nums">{replies.length}</span>
        </h2>
        {replies.length === 0 ? (
          <div className="rounded-lg border p-6 text-center text-sm text-muted-foreground">No replies yet.</div>
        ) : (
          <ul className="flex flex-col gap-2">
            {replies.map((r) => (
              <ReplyItem key={r.id} reply={r} isOwner={r.userId === user.id} canDelete={canModify(user, r.userId)} />
            ))}
          </ul>
        )}
        <ReplyForm threadId={thread.id} />
      </div>
    </div>
  );
}
