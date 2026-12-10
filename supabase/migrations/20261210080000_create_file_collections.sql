-- ============================================================
-- StudyVault - File collections (bulk share links)
-- Run this in: Supabase Dashboard > SQL Editor
-- ============================================================

CREATE TABLE IF NOT EXISTS file_collections (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token      text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(24), 'hex'),
  user_id    uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  label      text NOT NULL DEFAULT 'Shared Files',
  files      jsonb NOT NULL DEFAULT '[]'::jsonb,  -- array of {file_id, file_name, mime_type, file_size, signed_url, created_at}
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS file_collections_token_idx   ON file_collections (token);
CREATE INDEX IF NOT EXISTS file_collections_user_id_idx ON file_collections (user_id);

ALTER TABLE file_collections ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON file_collections TO authenticated;

DROP POLICY IF EXISTS "Owner can manage own collections" ON file_collections;
CREATE POLICY "Owner can view own collections"
ON file_collections FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Owner can create collections"
ON file_collections FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Owner can delete collections"
ON file_collections FOR DELETE TO authenticated
USING (auth.uid() = user_id);

-- Anyone can read a collection by token (for public share page)
GRANT SELECT ON file_collections TO anon;

DROP POLICY IF EXISTS "Anyone can read collection by token" ON file_collections;
CREATE POLICY "Anyone can read collection by token"
ON file_collections FOR SELECT TO anon
USING (true);
