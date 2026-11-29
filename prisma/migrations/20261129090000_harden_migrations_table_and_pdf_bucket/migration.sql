-- 1. Prisma's own bookkeeping table is the one table in `public` that never
-- got the deny-all treatment: RLS was off and the Data API roles still held
-- leftover TRUNCATE/REFERENCES/TRIGGER grants on it. Same fix as every app table.
-- ENABLE without FORCE: the table's owner (the role that runs migrations)
-- stays exempt, so `prisma migrate deploy` can always read its history.
ALTER TABLE public._prisma_migrations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public._prisma_migrations FROM anon, authenticated;

-- 2. Browsers now upload PDFs straight to Storage with a signed URL, so the
-- bucket itself enforces what the app already checks: private, PDF only,
-- 50 MB at most. Only runs where Supabase Storage exists (not on a plain
-- local Postgres). The bucket id matches SUPABASE_STORAGE_BUCKET's default;
-- change it here if that variable is set to something else.
DO $$
BEGIN
  IF to_regclass('storage.buckets') IS NOT NULL THEN
    UPDATE storage.buckets
       SET public = false,
           file_size_limit = 52428800,
           allowed_mime_types = ARRAY['application/pdf']
     WHERE id = 'pdfs';
  END IF;
END $$;
