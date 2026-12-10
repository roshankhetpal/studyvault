-- ============================================================
-- StudyVault - Folder shared links table
-- Run this in: Supabase Dashboard > SQL Editor
-- ============================================================

CREATE TABLE IF NOT EXISTS folder_shared_links (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token      text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(24), 'hex'),
  folder_id  uuid NOT NULL REFERENCES folders(id) ON DELETE CASCADE,
  user_id    uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS folder_shared_links_token_idx     ON folder_shared_links (token);
CREATE INDEX IF NOT EXISTS folder_shared_links_folder_id_idx ON folder_shared_links (folder_id);
CREATE INDEX IF NOT EXISTS folder_shared_links_user_id_idx   ON folder_shared_links (user_id);

ALTER TABLE folder_shared_links ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON folder_shared_links TO authenticated;

DROP POLICY IF EXISTS "Owner can view own folder shared links" ON folder_shared_links;
CREATE POLICY "Owner can view own folder shared links"
ON folder_shared_links FOR SELECT TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Owner can create folder shared links" ON folder_shared_links;
CREATE POLICY "Owner can create folder shared links"
ON folder_shared_links FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Owner can delete folder shared links" ON folder_shared_links;
CREATE POLICY "Owner can delete folder shared links"
ON folder_shared_links FOR DELETE TO authenticated
USING (auth.uid() = user_id);

-- Anyone (anon) can look up a folder share link by token
GRANT SELECT ON folder_shared_links TO anon;

DROP POLICY IF EXISTS "Anyone can read folder shared link by token" ON folder_shared_links;
CREATE POLICY "Anyone can read folder shared link by token"
ON folder_shared_links FOR SELECT TO anon
USING (true);
