-- ============================================================
-- StudyVault - Database schema and Row Level Security policies
-- Run this in: Supabase Dashboard > SQL Editor
-- ============================================================

-- 1. FOLDERS: one row per folder a student creates
CREATE TABLE IF NOT EXISTS folders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. USER_FILES: one row per uploaded file (metadata only, never contents)
CREATE TABLE IF NOT EXISTS user_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  folder_id uuid REFERENCES folders(id) ON DELETE SET NULL,
  file_name text NOT NULL,
  storage_path text NOT NULL,
  mime_type text NOT NULL,
  file_size bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes keep listing and searching fast as data grows
CREATE INDEX IF NOT EXISTS folders_user_id_idx ON folders (user_id);
CREATE INDEX IF NOT EXISTS user_files_user_id_idx ON user_files (user_id);
CREATE INDEX IF NOT EXISTS user_files_folder_id_idx ON user_files (folder_id);

-- 3. Enable Row Level Security on both tables
ALTER TABLE folders ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_files ENABLE ROW LEVEL SECURITY;

-- 4. The app signs every request in as an authenticated student
GRANT SELECT, INSERT, DELETE ON folders TO authenticated;
GRANT SELECT, INSERT, DELETE ON user_files TO authenticated;

-- 5. Owner-scoped policies: auth.uid() is the logged-in user's id.
--    Every operation is limited to rows whose user_id matches the caller.

-- folders
DROP POLICY IF EXISTS "Students can view own folders" ON folders;
CREATE POLICY "Students can view own folders"
ON folders FOR SELECT TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Students can create own folders" ON folders;
CREATE POLICY "Students can create own folders"
ON folders FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Students can delete own folders" ON folders;
CREATE POLICY "Students can delete own folders"
ON folders FOR DELETE TO authenticated
USING (auth.uid() = user_id);

-- user_files
DROP POLICY IF EXISTS "Students can view own files" ON user_files;
CREATE POLICY "Students can view own files"
ON user_files FOR SELECT TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Students can upload own files" ON user_files;
CREATE POLICY "Students can upload own files"
ON user_files FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Students can delete own files" ON user_files;
CREATE POLICY "Students can delete own files"
ON user_files FOR DELETE TO authenticated
USING (auth.uid() = user_id);
