import { supabase } from '@/lib/supabaseClient';

// ---------- Folders ----------

export async function getFolders() {
  const { data, error } = await supabase
    .from('folders')
    .select('*')
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data;
}

export async function createFolder(name) {
  const { data, error } = await supabase
    .from('folders')
    .insert({ name })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteFolder(folderId) {
  const { error } = await supabase.from('folders').delete().eq('id', folderId);
  if (error) throw error;
}

export async function getFolder(folderId) {
  const { data, error } = await supabase
    .from('folders')
    .select('id, name')
    .eq('id', folderId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

// ---------- Files ----------

export async function getFiles(folderId = null) {
  let query = supabase
    .from('user_files')
    .select('*, folders(name)')
    .order('created_at', { ascending: false });

  if (folderId === null) {
    query = query.is('folder_id', null);
  } else {
    query = query.eq('folder_id', folderId);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data.map(withFolderName);
}

export async function getAllFiles() {
  const { data, error } = await supabase
    .from('user_files')
    .select('*, folders(name)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data.map(withFolderName);
}

export async function searchFiles(searchTerm) {
  const { data, error } = await supabase
    .from('user_files')
    .select('*, folders(name)')
    .ilike('file_name', `%${searchTerm}%`)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data.map(withFolderName);
}

// Flattens the joined folder name onto the record for easy display.
function withFolderName(record) {
  return { ...record, folder_name: record.folders?.name ?? null };
}

export async function deleteFileRecord(fileId) {
  const { error } = await supabase.from('user_files').delete().eq('id', fileId);
  if (error) throw error;
}

/**
 * Uploads a file to the student-files bucket under the user's own folder,
 * then saves its metadata in the user_files table.
 * If the metadata insert fails, the uploaded storage object is removed so
 * no orphaned file is left behind.
 */
export async function uploadFile(file, folderId, onProgress) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Your session has expired. Please log in again and retry.');

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const uniqueName = `${Date.now()}_${safeName}`;
  const storagePath = `${user.id}/${uniqueName}`;

  const { error: uploadError } = await supabase.storage
    .from('student-files')
    .upload(storagePath, file, {
      contentType: file.type,
      onProgress: (evt) => {
        if (onProgress && evt.total) onProgress(Math.round((evt.loaded / evt.total) * 100));
      },
    });

  if (uploadError) {
    throw new Error(`Upload failed: ${uploadError.message}. Please try again.`);
  }

  const { data: record, error: recordError } = await supabase
    .from('user_files')
    .insert({
      file_name: file.name,
      storage_path: storagePath,
      mime_type: file.type,
      file_size: file.size,
      folder_id: folderId,
    })
    .select()
    .single();

  if (recordError) {
    // Metadata failed: remove the stored object so no orphaned file is left behind.
    await supabase.storage.from('student-files').remove([storagePath]);
    throw new Error(
      'The file was uploaded but saving its details failed. The upload was rolled back - please try again.'
    );
  }

  return withFolderName(record);
}

/**
 * Downloads a file using a short-lived signed URL (bucket is private).
 */
export async function downloadFile(fileRecord) {
  const { data, error } = await supabase.storage
    .from('student-files')
    .createSignedUrl(fileRecord.storage_path, 60);

  if (error || !data) throw new Error('Could not create a download link for this file.');

  // Fetch the file and trigger a browser download with its original name.
  const response = await fetch(data.signedUrl);
  if (!response.ok) throw new Error('Download failed. Please try again.');

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileRecord.file_name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/**
 * Removes both the storage object and the database record for a file.
 */
export async function deleteFile(fileRecord) {
  const { error: storageError } = await supabase.storage
    .from('student-files')
    .remove([fileRecord.storage_path]);
  if (storageError) throw storageError;

  await deleteFileRecord(fileRecord.id);
}

// ---------- Shared Links ----------

/**
 * Creates a permanent share link for a file.
 * Generates a 10-year signed URL at creation time so anonymous users
 * can download without needing storage permissions.
 */
export async function createShareLink(fileId) {
  // First get the file's storage path
  const { data: fileRecord, error: fileError } = await supabase
    .from('user_files')
    .select('storage_path')
    .eq('id', fileId)
    .single();
  if (fileError) throw new Error(`Could not find file: ${fileError.message}`);

  // Generate a 10-year signed URL (315360000 seconds)
  const { data: urlData, error: urlError } = await supabase.storage
    .from('student-files')
    .createSignedUrl(fileRecord.storage_path, 315360000);
  if (urlError || !urlData) throw new Error(`Could not generate download link: ${urlError?.message}`);

  // Save the share link with the pre-generated signed URL
  const { data, error } = await supabase
    .from('shared_links')
    .insert({ file_id: fileId, signed_url: urlData.signedUrl })
    .select()
    .single();
  if (error) throw new Error(`Could not create share link: ${error.message}`);
  return data;
}

/**
 * Returns the existing share link row for a file, or null if none exists.
 */
export async function getShareLink(fileId) {
  const { data, error } = await supabase
    .from('shared_links')
    .select('*')
    .eq('file_id', fileId)
    .maybeSingle();
  if (error) throw new Error(`Could not fetch share link: ${error.message}`);
  return data;
}

/**
 * Revokes (deletes) a share link by its id.
 */
export async function revokeShareLink(shareLinkId) {
  const { error } = await supabase
    .from('shared_links')
    .delete()
    .eq('id', shareLinkId);
  if (error) throw new Error(`Could not revoke share link: ${error.message}`);
}

/**
 * Looks up shared file metadata by token using a public view.
 * No auth required — anon can read shared_file_view.
 */
export async function getSharedFileByToken(token) {
  const { data, error } = await supabase
    .from('shared_file_view')
    .select('*')
    .eq('token', token)
    .maybeSingle();
  if (error) throw new Error(`Could not load shared file: ${error.message}`);
  return data;
}

/**
 * Creates a short-lived signed URL for a shared file (used on the public share page).
 * The bucket is private so a signed URL is required even for anon access.
 */
export async function getSharedFileSignedUrl(storagePath) {
  const { data, error } = await supabase.storage
    .from('student-files')
    .createSignedUrl(storagePath, 60 * 60); // 1 hour
  if (error || !data) throw new Error('Could not generate download link.');
  return data.signedUrl;
}

// ---------- Folder Share Links ----------

/**
 * Creates a permanent share link for an entire folder.
 * Generates 10-year signed URLs for all current files in the folder
 * and stores them in file_signed_urls so anon users can download.
 */
export async function createFolderShareLink(folderId) {
  // Get all files in this folder
  const { data: files, error: filesError } = await supabase
    .from('user_files')
    .select('id, file_name, storage_path, mime_type, file_size, created_at')
    .eq('folder_id', folderId);
  if (filesError) throw new Error(`Could not fetch folder files: ${filesError.message}`);

  // Generate 10-year signed URLs for each file
  const fileSignedUrls = [];
  for (const file of files || []) {
    const { data: urlData, error: urlError } = await supabase.storage
      .from('student-files')
      .createSignedUrl(file.storage_path, 315360000);
    if (!urlError && urlData) {
      fileSignedUrls.push({
        file_id:      file.id,
        file_name:    file.file_name,
        mime_type:    file.mime_type,
        file_size:    file.file_size,
        storage_path: file.storage_path,
        created_at:   file.created_at,
        signed_url:   urlData.signedUrl,
      });
    }
  }

  const { data, error } = await supabase
    .from('folder_shared_links')
    .insert({ folder_id: folderId, file_signed_urls: fileSignedUrls })
    .select()
    .single();
  if (error) throw new Error(`Could not create folder share link: ${error.message}`);
  return data;
}

/**
 * Returns the existing folder share link row for a folder, or null if none exists.
 */
export async function getFolderShareLink(folderId) {
  const { data, error } = await supabase
    .from('folder_shared_links')
    .select('*')
    .eq('folder_id', folderId)
    .maybeSingle();
  if (error) throw new Error(`Could not fetch folder share link: ${error.message}`);
  return data;
}

/**
 * Revokes (deletes) a folder share link by its id.
 */
export async function revokeFolderShareLink(shareLinkId) {
  const { error } = await supabase
    .from('folder_shared_links')
    .delete()
    .eq('id', shareLinkId);
  if (error) throw new Error(`Could not revoke folder share link: ${error.message}`);
}

/**
 * Looks up a folder and its files by share token (used on the public shared folder page).
 * Returns { token, created_at, folders: { id, name }, files: [...] } or null.
 */
export async function getSharedFolderByToken(token) {
  // Get the share link row including stored signed URLs (anon can read folder_shared_links)
  const { data: linkRow, error: linkError } = await supabase
    .from('folder_shared_links')
    .select('id, token, folder_id, created_at, file_signed_urls')
    .eq('token', token)
    .maybeSingle();
  if (linkError) throw new Error(`Could not load shared folder: ${linkError.message}`);
  if (!linkRow) return null;

  // Get the folder name (anon policy allows reading shared folders)
  const { data: folderRow, error: folderError } = await supabase
    .from('folders')
    .select('id, name')
    .eq('id', linkRow.folder_id)
    .maybeSingle();
  if (folderError) throw new Error(`Could not load folder details: ${folderError.message}`);

  return {
    ...linkRow,
    folders: folderRow,
    files: linkRow.file_signed_urls || [],
  };
}

// ---------- Rename ----------

/** Renames a file (updates the display name in user_files). */
export async function renameFile(fileId, newName) {
  const { error } = await supabase
    .from('user_files')
    .update({ file_name: newName.trim() })
    .eq('id', fileId);
  if (error) throw new Error(`Could not rename file: ${error.message}`);
}

/** Renames a folder. */
export async function renameFolder(folderId, newName) {
  const { error } = await supabase
    .from('folders')
    .update({ name: newName.trim() })
    .eq('id', folderId);
  if (error) throw new Error(`Could not rename folder: ${error.message}`);
}

// ---------- File Collections (Bulk Share) ----------

/**
 * Creates a shareable collection from an array of file records.
 * Generates 10-year signed URLs for each file and stores them in the collection.
 */
export async function createFileCollection(files, label = 'Shared Files') {
  const fileEntries = [];
  for (const file of files) {
    const { data: urlData, error: urlError } = await supabase.storage
      .from('student-files')
      .createSignedUrl(file.storage_path, 315360000); // 10 years
    if (!urlError && urlData) {
      fileEntries.push({
        file_id:    file.id,
        file_name:  file.file_name,
        mime_type:  file.mime_type,
        file_size:  file.file_size,
        created_at: file.created_at,
        signed_url: urlData.signedUrl,
      });
    }
  }

  const { data, error } = await supabase
    .from('file_collections')
    .insert({ label, files: fileEntries })
    .select()
    .single();
  if (error) throw new Error(`Could not create collection: ${error.message}`);
  return data;
}

/**
 * Looks up a file collection by token (public page).
 */
export async function getFileCollectionByToken(token) {
  const { data, error } = await supabase
    .from('file_collections')
    .select('*')
    .eq('token', token)
    .maybeSingle();
  if (error) throw new Error(`Could not load collection: ${error.message}`);
  return data;
}
