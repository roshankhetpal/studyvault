-- ============================================================
-- StudyVault - Shared links table
-- Run this in: Supabase Dashboard > SQL Editor
-- ============================================================

-- One row per share link a student creates for a file.
CREATE TABLE IF NOT EXISTS shared_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(24), 'hex'),
  file_id uuid NOT NULL REFERENCES user_files(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS shared_links_token_idx ON shared_links (token);
CREATE INDEX IF NOT EXISTS shared_links_file_id_idx ON shared_links (file_id);
CREATE INDEX IF NOT EXISTS shared_links_user_id_idx ON shared_links (user_id);

-- Enable Row Level Security
ALTER TABLE shared_links ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON shared_links TO authenticated;

-- Owner can view their own share links
DROP POLICY IF EXISTS "Owner can view own shared links" ON shared_links;
CREATE POLICY "Owner can view own shared links"
ON shared_links FOR SELECT TO authenticated
USING (auth.uid() = user_id);

-- Owner can create share links for their own files
DROP POLICY IF EXISTS "Owner can create shared links" ON shared_links;
CREATE POLICY "Owner can create shared links"
ON shared_links FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Owner can delete (revoke) their own share links
DROP POLICY IF EXISTS "Owner can delete shared links" ON shared_links;
CREATE POLICY "Owner can delete shared links"
ON shared_links FOR DELETE TO authenticated
USING (auth.uid() = user_id);

-- Anyone (including anonymous users) can look up a link by token to preview/download it.
-- This is what powers the public /share/:token page.
GRANT SELECT ON shared_links TO anon;

DROP POLICY IF EXISTS "Anyone can read shared link by token" ON shared_links;
CREATE POLICY "Anyone can read shared link by token"
ON shared_links FOR SELECT TO anon
USING (true);

-- ============================================================
-- Public view: exposes file metadata only for files that have
-- an active share link. Anon users can read this safely.
-- ============================================================
CREATE OR REPLACE VIEW public.shared_file_view AS
  SELECT
    sl.token,
    sl.created_at  AS shared_at,
    uf.id          AS file_id,
    uf.file_name,
    uf.storage_path,
    uf.mime_type,
    uf.file_size,
    uf.created_at  AS uploaded_at,
    f.name         AS folder_name
  FROM shared_links sl
  JOIN user_files uf ON uf.id = sl.file_id
  LEFT JOIN folders f ON f.id = uf.folder_id;

-- Allow anon to query the view
GRANT SELECT ON public.shared_file_view TO anon;
GRANT SELECT ON public.shared_file_view TO authenticated;
