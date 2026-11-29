"use client";

import { useActionState, useEffect, useRef } from "react";
import { deleteCommentAction, postCommentAction } from "@/lib/actions/comments";
import { canModify, type Role } from "@/lib/auth/permissions";
import { ConfirmDeleteButton } from "@/components/ui/confirm-delete-button";
import { IDLE_STATE } from "@/lib/action-state";
import type { CommentItem } from "@/lib/data/comments";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function CommentSection({
  pdfId,
  comments,
  viewer,
}: {
  pdfId: number;
  comments: CommentItem[];
  viewer: { id: number; role: Role };
}) {
  const action = postCommentAction.bind(null, String(pdfId));
  const [state, formAction, pending] = useActionState(action, IDLE_STATE);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.status === "success") formRef.current?.reset();
  }, [state]);

  return (
    <section aria-labelledby="comments-h" className="flex min-h-0 flex-col border-t xl:border-t-0 xl:border-l">
      <h3 id="comments-h" className="px-4 pt-4 pb-2 text-sm font-semibold sm:px-6 xl:px-4">
        Comments <span className="text-muted-foreground font-normal tabular-nums">{comments.length}</span>
      </h3>
      <div className="flex-1 overflow-y-auto px-4 pb-2 sm:px-6 xl:px-4">
        {comments.length === 0 ? (
          <p className="text-muted-foreground py-6 text-sm">No comments yet. Ask a question or add a tip for your batch.</p>
        ) : (
          <ul className="flex flex-col">
            {comments.map((c) => (
              <li key={c.id} className="border-b py-3 last:border-b-0">
                <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                  <span className="min-w-0 truncate font-semibold">{c.userName}</span>
                  <span className="flex shrink-0 items-center gap-1">
                    <time dateTime={c.createdAt} className="text-muted-foreground" suppressHydrationWarning>
                      {timeAgo(c.createdAt)}
                    </time>
                    {canModify(viewer, c.userId) && (
                      <ConfirmDeleteButton
                        size="xs"
                        variant="ghost"
                        confirmText={c.userId === viewer.id ? "Delete your comment?" : `Delete this comment by ${c.userName}?`}
                        action={() => deleteCommentAction(String(c.id))}
                      />
                    )}
                  </span>
                </div>
                <p className="text-sm whitespace-pre-wrap break-words">{c.text}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div aria-live="polite" className="px-4 sm:px-6 xl:px-4">
        {state.status === "error" && (
          <Alert variant="destructive" className="mb-2">
            <AlertDescription>{state.message}</AlertDescription>
          </Alert>
        )}
      </div>

      <form ref={formRef} action={formAction} className="flex items-end gap-2 border-t p-3 sm:px-6 xl:px-3">
        <label htmlFor="comment-text" className="sr-only">
          Add a comment
        </label>
        <Textarea
          id="comment-text"
          name="text"
          placeholder="Add a comment…"
          required
          maxLength={2000}
          className="min-h-10 flex-1 resize-y"
        />
        <Button type="submit" disabled={pending} className="bg-cta text-cta-foreground hover:bg-cta/90 h-10">
          {pending ? "Posting…" : "Post"}
        </Button>
      </form>
    </section>
  );
}
