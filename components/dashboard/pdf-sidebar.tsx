"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronLeft, FileText, Upload } from "lucide-react";
import { branchLabel } from "@/lib/constants";
import type { PdfListItem } from "@/lib/data/pdfs";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function PdfSidebar({
  pdfs,
  branch,
  semester,
  canUpload,
}: {
  pdfs: PdfListItem[];
  branch: string;
  semester: string;
  canUpload: boolean;
}) {
  const [search, setSearch] = useState("");
  const params = useParams<{ id?: string }>();
  const activeId = params.id ? Number(params.id) : null;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return pdfs;
    return pdfs.filter((p) => p.title.toLowerCase().includes(q));
  }, [pdfs, search]);

  return (
    <aside
      aria-label="Notes"
      // On phones the list and an open note are separate screens: the list hides while a note is open.
      className={cn(
        "bg-muted/40 flex flex-col border-r md:sticky md:top-14 md:h-[calc(100svh-3.5rem)]",
        activeId !== null && "max-md:hidden"
      )}
    >
      <div className="border-b px-4 py-4">
        <Link
          href={`/dashboard/${branch}`}
          className="text-muted-foreground hover:text-foreground -ml-1 inline-flex min-h-8 items-center gap-1 text-sm"
        >
          <ChevronLeft className="size-4" aria-hidden />
          All semesters
        </Link>
        <h1 className="font-heading mt-1 text-xl font-semibold">{branchLabel(branch)}</h1>
        <p className="text-muted-foreground text-sm">
          {semester} · {pdfs.length} {pdfs.length === 1 ? "note" : "notes"}
        </p>
        {canUpload && (
          <Link
            href="/admin"
            className="text-accent-foreground hover:bg-accent mt-3 -ml-2 inline-flex min-h-9 items-center gap-1.5 rounded-md px-2 text-sm font-medium"
          >
            <Upload className="size-4" aria-hidden />
            Upload a note
          </Link>
        )}
      </div>

      <div className="border-b p-3">
        <label htmlFor="pdf-search" className="sr-only">
          Search notes by title
        </label>
        <Input
          id="pdf-search"
          type="search"
          placeholder="Search notes…"
          value={search}
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {filtered.length === 0 ? (
          <p className="text-muted-foreground p-6 text-center text-sm">
            {search ? `No notes match “${search.trim()}”.` : "No notes for this semester yet."}
          </p>
        ) : (
          <ul className="flex flex-col gap-0.5">
            {filtered.map((pdf) => {
              const active = pdf.id === activeId;
              return (
                <li key={pdf.id}>
                  <Link
                    href={`/dashboard/${branch}/${encodeURIComponent(semester)}/${pdf.id}`}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
                      active ? "bg-accent text-accent-foreground" : "hover:bg-muted"
                    )}
                  >
                    <FileText className={cn("mt-0.5 size-4 shrink-0", active ? "" : "text-muted-foreground")} aria-hidden />
                    <span className="min-w-0">
                      <span className="block font-medium break-words">{pdf.title}</span>
                      <span className={cn("block text-xs", active ? "opacity-80" : "text-muted-foreground")}>
                        {formatDate(pdf.uploadDate)}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
}
