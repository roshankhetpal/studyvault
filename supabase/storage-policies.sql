-- ============================================================
-- StudyVault - Private storage bucket and access policies
-- Run this in: Supabase Dashboard > SQL Editor (after schema.sql)
-- ============================================================

-- 1. Create the private bucket (idempotent: does nothing if it exists).
--    allowed_mime_types blocks unsupported types at the storage level too.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'student-files') THEN
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES (
      'student-files',
      'student-files',
      false,               -- private: no public URLs, downloads via signed URLs only
      52428800,            -- 50 MB hard limit at the storage layer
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

-- 2. Storage policies: files live under "<user_id>/..." so the first path
--    folder identifies the owner. (storage.foldername splits the path.)

-- Read / download: only your own files
DROP POLICY IF EXISTS "Students can download own files" ON storage.objects;
CREATE POLICY "Students can download own files"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'student-files'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Upload: only into your own folder
DROP POLICY IF EXISTS "Students can upload own files" ON storage.objects;
CREATE POLICY "Students can upload own files"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'student-files'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Delete: only your own files
DROP POLICY IF EXISTS "Students can delete own files" ON storage.objects;
CREATE POLICY "Students can delete own files"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'student-files'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
