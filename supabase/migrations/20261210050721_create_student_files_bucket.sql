/*
# Private student-files storage bucket with owner-scoped access

1. Storage
- Creates a PRIVATE bucket named `student-files` (public access disabled, 50 MB per file limit).
- Files are stored under a user-specific prefix: `<user_id>/<unique-name>.<ext>`,
  so each student's documents live inside their own folder in the bucket.

2. Security
- Storage policies on storage.objects scoped to the `student-files` bucket:
  - SELECT (read/download): only when the object's owner is the signed-in user.
  - INSERT (upload): only when the object path starts with the signed-in user's own id.
  - DELETE (remove): only when the object's owner is the signed-in user.
- The bucket stays private: download URLs are short-lived signed URLs generated
  for the authenticated owner, never permanent public links.
- Grants are handled by Supabase's storage schema automatically.

3. Notes
- Idempotent: bucket creation uses a DO block, policies are dropped before creation.
*/

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'student-files') THEN
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES (
      'student-files',
      'student-files',
      false,
      52428800,
      ARRAY[
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-powerpoint',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'image/jpeg',
        'image/png',
        'text/plain'
      ]
    );
  END IF;
END $$;

DROP POLICY IF EXISTS "Students can download own files" ON storage.objects;
CREATE POLICY "Students can download own files"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'student-files'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "Students can upload own files" ON storage.objects;
CREATE POLICY "Students can upload own files"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'student-files'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "Students can delete own files" ON storage.objects;
CREATE POLICY "Students can delete own files"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'student-files'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
