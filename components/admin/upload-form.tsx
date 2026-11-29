"use client";

import { useRef, useState } from "react";
import { FileText } from "lucide-react";
import { finishPdfUploadAction, startPdfUploadAction } from "@/lib/actions/pdf";
import { SEMESTERS, DEPARTMENT_GROUPS } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

type Status =
  | { kind: "idle" }
  | { kind: "uploading"; percent: number }
  | { kind: "saving" }
  | { kind: "done"; title: string }
  | { kind: "error"; message: string };

// The file goes from the browser straight to Supabase Storage through a
// one-off signed URL (XHR rather than fetch, for upload progress); the app
// only checks the admin before and the stored file after.
function putFile(url: string, file: File, onProgress: (percent: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("content-type", "application/pdf");
    xhr.setRequestHeader("x-upsert", "false");
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`Upload failed (${xhr.status})`)));
    xhr.onerror = () => reject(new Error("Upload failed. Check your connection and try again."));
    xhr.send(file);
  });
}

export function UploadForm() {
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [fileName, setFileName] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const busy = status.kind === "uploading" || status.kind === "saving";

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const file = fileInputRef.current?.files?.[0];
    if (!file) return setStatus({ kind: "error", message: "Choose a PDF file" });
    const fields = {
      title: String(data.get("title") ?? ""),
      branch: String(data.get("branch") ?? ""),
      semester: String(data.get("semester") ?? ""),
    };

    setStatus({ kind: "uploading", percent: 0 });
    const start = await startPdfUploadAction(fields, { name: file.name, size: file.size });
    if (start.status === "error") return setStatus({ kind: "error", message: start.message });

    try {
      await putFile(start.uploadUrl, file, (percent) => setStatus({ kind: "uploading", percent }));
    } catch (err) {
      return setStatus({ kind: "error", message: err instanceof Error ? err.message : "Upload failed" });
    }

    setStatus({ kind: "saving" });
    const done = await finishPdfUploadAction(start.key, fields);
    if (done.status === "error") return setStatus({ kind: "error", message: done.message });

    formRef.current?.reset();
    setFileName("");
    setStatus({ kind: "done", title: fields.title });
  }

  return (
    <div>
      <div aria-live="polite">
        {status.kind === "error" && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{status.message}</AlertDescription>
          </Alert>
        )}
        {status.kind === "done" && (
          <Alert className="mb-4">
            <AlertDescription>Uploaded “{status.title}”.</AlertDescription>
          </Alert>
        )}
      </div>

      <form ref={formRef} onSubmit={onSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="pdf-title">Title</Label>
          <Input id="pdf-title" name="title" placeholder="e.g. Data Structures, Lecture 3…" required maxLength={255} autoComplete="off" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="pdf-branch">Branch</Label>
            <Select name="branch" required>
              <SelectTrigger id="pdf-branch" className="w-full">
                <SelectValue placeholder="Select branch" />
              </SelectTrigger>
              <SelectContent>
                {DEPARTMENT_GROUPS.map((dept) => (
                  <SelectGroup key={dept.name}>
                    <SelectLabel>{dept.name}</SelectLabel>
                    {dept.branches.map((branch) => (
                      <SelectItem key={branch.value} value={branch.value}>
                        {branch.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="pdf-semester">Semester</Label>
            <Select name="semester" required>
              <SelectTrigger id="pdf-semester" className="w-full">
                <SelectValue placeholder="Select semester" />
              </SelectTrigger>
              <SelectContent>
                {SEMESTERS.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="pdf-file">PDF file</Label>
          <div
            className={cn(
              "relative rounded-lg border-2 border-dashed text-center transition-colors focus-within:border-ring",
              dragOver ? "border-cta bg-accent" : "border-border"
            )}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              const file = e.dataTransfer.files[0];
              if (file && file.type === "application/pdf" && fileInputRef.current) {
                const dt = new DataTransfer();
                dt.items.add(file);
                fileInputRef.current.files = dt.files;
                setFileName(file.name);
              }
            }}
          >
            {/* the real input covers the drop zone, so it is clickable and keyboard-focusable as itself */}
            <input
              ref={fileInputRef}
              id="pdf-file"
              name="file"
              type="file"
              accept=".pdf,application/pdf"
              required
              className="absolute inset-0 cursor-pointer opacity-0"
              onChange={(e) => setFileName(e.target.files?.[0]?.name ?? "")}
            />
            <div className="pointer-events-none p-8">
              <FileText className="text-muted-foreground mx-auto mb-2 size-9" aria-hidden />
              <p className="text-sm">Choose a PDF or drop it here</p>
              <p className="text-muted-foreground mt-1 text-xs">Up to 50 MB</p>
              {fileName && <span className="mt-2 block truncate text-sm font-semibold">{fileName}</span>}
            </div>
          </div>
        </div>

        {status.kind === "uploading" && (
          <div className="flex items-center gap-3">
            <progress className="h-2 flex-1 accent-[var(--cta)]" max={100} value={status.percent} aria-label="Upload progress" />
            <span className="w-10 text-right text-sm tabular-nums">{status.percent}%</span>
          </div>
        )}

        <Button type="submit" disabled={busy} className="bg-cta text-cta-foreground hover:bg-cta/90 min-h-11">
          {status.kind === "uploading" ? "Uploading…" : status.kind === "saving" ? "Checking the file…" : "Upload note"}
        </Button>
      </form>
    </div>
  );
}
