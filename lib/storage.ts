import "server-only";
import { createClient } from "@supabase/supabase-js";

// Service-role client: server-side only, bypasses bucket RLS. The bucket
// itself is kept private — access control is enforced by the app (every
// URL handed out here is short-lived and only issued after the app's own
// permission check), so this must never be exposed to the browser.
const supabase = createClient(
  process.env.SUPABASE_URL as string,
  process.env.SUPABASE_SERVICE_ROLE_KEY as string,
  { auth: { persistSession: false } }
);

const bucket = () => supabase.storage.from(process.env.SUPABASE_STORAGE_BUCKET || "pdfs");

export const MAX_PDF_BYTES = 50 * 1024 * 1024;

// The browser uploads straight to Storage with this one-off URL, so a PDF
// never passes through a Vercel function (whose request body is capped at
// 4.5 MB). It is valid for one object key only, and can't overwrite.
export async function createPdfUploadUrl(key: string): Promise<string> {
  const { data, error } = await bucket().createSignedUploadUrl(key);
  if (error) throw error;
  return data.signedUrl;
}

export async function getSignedPdfUrl(key: string, expiresInSeconds = 60): Promise<string> {
  const { data, error } = await bucket().createSignedUrl(key, expiresInSeconds);
  if (error) throw error;
  return data.signedUrl;
}

// Reads the first bytes and total size of an uploaded object without
// downloading it, so an upload can be checked before it is recorded.
export async function inspectPdf(key: string): Promise<{ head: Buffer; size: number } | null> {
  let url: string;
  try {
    url = await getSignedPdfUrl(key, 30);
  } catch {
    return null;
  }
  const res = await fetch(url, { headers: { Range: "bytes=0-4" } });
  if (!res.ok) return null;
  const head = Buffer.from(await res.arrayBuffer()).subarray(0, 5);
  // "bytes 0-4/123456" on a ranged reply; a server that ignores Range sends the whole file.
  const total = res.headers.get("content-range")?.split("/")[1];
  const size = total ? Number(total) : Number(res.headers.get("content-length"));
  return { head, size };
}

export async function deletePdf(key: string): Promise<void> {
  const { error } = await bucket().remove([key]);
  if (error) throw error;
}
