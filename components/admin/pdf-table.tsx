"use client";

import { deletePdfAction } from "@/lib/actions/pdf";
import { branchLabel } from "@/lib/constants";
import type { PdfListItem } from "@/lib/data/pdfs";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ConfirmDeleteButton } from "@/components/ui/confirm-delete-button";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function PdfTable({ pdfs }: { pdfs: PdfListItem[] }) {
  if (pdfs.length === 0) {
    return <div className="p-8 text-center text-sm text-muted-foreground">No notes uploaded yet.</div>;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Title</TableHead>
          <TableHead className="hidden md:table-cell">Branch</TableHead>
          <TableHead className="hidden md:table-cell">Semester</TableHead>
          <TableHead className="hidden md:table-cell">Uploaded by</TableHead>
          <TableHead className="hidden md:table-cell">Date</TableHead>
          <TableHead>Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {pdfs.map((pdf) => (
          <TableRow key={pdf.id}>
            <TableCell className="max-w-64 whitespace-normal md:truncate">{pdf.title}</TableCell>
            <TableCell className="hidden md:table-cell">
              <Badge variant="secondary">{branchLabel(pdf.branch)}</Badge>
            </TableCell>
            <TableCell className="hidden md:table-cell">
              <Badge variant="secondary">{pdf.semester}</Badge>
            </TableCell>
            <TableCell className="hidden md:table-cell">{pdf.uploadedBy}</TableCell>
            <TableCell className="hidden md:table-cell">{formatDate(pdf.uploadDate)}</TableCell>
            <TableCell>
              <ConfirmDeleteButton
                confirmText={`Delete “${pdf.title}” and its comments? This can't be undone.`}
                action={() => deletePdfAction(String(pdf.id))}
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
