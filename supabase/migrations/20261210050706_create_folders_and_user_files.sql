/*
# Cloud Student File Manager - folders and user_files tables

1. New Tables
- `folders`
  - `id` (uuid, primary key, auto-generated)
  - `user_id` (uuid, not null, defaults to the signed-in user, references auth.users)
  - `name` (text, not null, folder name shown to the student)
  - `created_at` (timestamp, when the folder was created)
- `user_files`
  - `id` (uuid, primary key, auto-generated)
  - `user_id` (uuid, not null, defaults to the signed-in user, references auth.users)
  - `folder_id` (uuid, nullable, references folders; null means the file is not inside any folder)
  - `file_name` (text, not null, original name of the uploaded file)
  - `storage_path` (text, not null, path of the file inside the student-files storage bucket)
  - `mime_type` (text, not null, e.g. application/pdf)
  - `file_size` (bigint, not null, size in bytes)
  - `created_at` (timestamp, when the file was uploaded)

2. Indexes
- `folders_user_id_idx` on folders(user_id) - faster listing of a user's folders
- `user_files_user_id_idx` on user_files(user_id) - faster listing of a user's files
- `user_files_folder_id_idx` on user_files(folder_id) - faster listing of files inside a folder

3. Security
- Enable Row Level Security on both tables.
- Grant SELECT, INSERT, DELETE on both tables to `authenticated` only (the app requires sign-in; UPDATE is not needed because files are immutable once uploaded).
- Four owner-scoped policies per table (SELECT / INSERT / DELETE), each checking `auth.uid() = user_id`, so a student can never read, create or remove another student's records.
- `user_id` defaults to `auth.uid()` so the frontend can insert rows without passing the owner id explicitly.

4. Notes
- No top-level transaction control is used; the platform wraps the migration automatically.
- The migration is idempotent: tables use IF NOT EXISTS and policies are dropped before creation.
- Deletes cascade: removing a folder does not delete its file records' contents, but file rows keep a valid foreign key because folder deletion is handled by the app (files must be moved or deleted first).
*/

CREATE TABLE IF NOT EXISTS folders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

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

CREATE INDEX IF NOT EXISTS folders_user_id_idx ON folders (user_id);
CREATE INDEX IF NOT EXISTS user_files_user_id_idx ON user_files (user_id);
CREATE INDEX IF NOT EXISTS user_files_folder_id_idx ON user_files (folder_id);

ALTER TABLE folders ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_files ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON folders TO authenticated;
GRANT SELECT, INSERT, DELETE ON user_files TO authenticated;

DROP POLICY IF EXISTS "Students can view own folders" ON folders;
CREATE POLICY "Students can view own folders"
ON folders FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Students can create own folders" ON folders;
CREATE POLICY "Students can create own folders"
ON folders FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Students can delete own folders" ON folders;
CREATE POLICY "Students can delete own folders"
ON folders FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Students can view own files" ON user_files;
CREATE POLICY "Students can view own files"
ON user_files FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Students can upload own files" ON user_files;
CREATE POLICY "Students can upload own files"
ON user_files FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Students can delete own files" ON user_files;
CREATE POLICY "Students can delete own files"
ON user_files FOR DELETE
TO authenticated
USING (auth.uid() = user_id);
