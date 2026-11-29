import { FileText } from "lucide-react";

export const metadata = { title: "Notes — Cram Cloud" };

export default function BranchSemesterEmptyState() {
  return (
    <div className="flex min-h-[60svh] flex-1 flex-col items-center justify-center gap-3 p-8 text-center max-md:hidden">
      <span className="bg-accent flex size-14 items-center justify-center rounded-full">
        <FileText className="text-accent-foreground size-6" aria-hidden />
      </span>
      <p className="text-muted-foreground">Choose a note from the list to read it here.</p>
    </div>
  );
}
