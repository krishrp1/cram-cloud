import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ExternalLink } from "lucide-react";
import { getPdfById } from "@/lib/data/pdfs";
import { listCommentsForPdf } from "@/lib/data/comments";
import { parseId } from "@/lib/parseId";
import { CommentSection } from "@/components/dashboard/comment-section";
import { requireUser } from "@/lib/auth/dal";
import { branchLabel } from "@/lib/constants";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const pdf = await getPdfById((await params).id);
  return { title: pdf ? `${pdf.title} — Cram Cloud` : "Cram Cloud" };
}

export default async function PdfDetailPage({
  params,
}: {
  params: Promise<{ branch: string; semester: string; id: string }>;
}) {
  const raw = await params;
  // Route params arrive percent-encoded as-is in this Next.js version.
  const branch = decodeURIComponent(raw.branch);
  const semester = decodeURIComponent(raw.semester);
  // Comments only need the numeric id (derivable synchronously from the
  // route param), not the resolved pdf row, so the queries run concurrently.
  const id = parseId(raw.id);
  const [user, pdf, comments] = await Promise.all([
    requireUser(),
    getPdfById(raw.id),
    id === null ? Promise.resolve([]) : listCommentsForPdf(id),
  ]);
  if (!pdf || pdf.branch !== branch || pdf.semester !== semester) notFound();
  const fileUrl = `/api/pdf/${pdf.id}/file`;

  return (
    <div className="flex flex-col xl:grid xl:h-[calc(100svh-3.5rem)] xl:grid-cols-[1fr_360px]">
      <div className="flex min-w-0 flex-col xl:h-full">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <Link
              href={`/dashboard/${branch}/${encodeURIComponent(semester)}`}
              className="text-muted-foreground hover:text-foreground -ml-1 inline-flex min-h-8 items-center gap-1 text-sm md:hidden"
            >
              <ChevronLeft className="size-4" aria-hidden />
              {branchLabel(branch)} · {semester}
            </Link>
            <h2 className="font-heading text-xl font-semibold text-balance break-words">{pdf.title}</h2>
            <p className="text-muted-foreground text-sm">
              {semester} · {formatDate(pdf.uploadDate)}
            </p>
          </div>
          <a
            href={fileUrl}
            target="_blank"
            rel="noopener"
            className="hover:bg-muted inline-flex min-h-10 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium"
          >
            Open PDF
            <ExternalLink className="size-3.5" aria-hidden />
          </a>
        </div>

        {/* phones can't show a PDF inline well; they get the Open PDF button above instead */}
        <iframe src={`${fileUrl}#navpanes=0`} title={pdf.title} className="bg-muted/30 hidden h-[75svh] w-full border-none sm:block xl:h-auto xl:flex-1" />
      </div>

      <CommentSection pdfId={pdf.id} comments={comments} viewer={{ id: user.id, role: user.role }} />
    </div>
  );
}
