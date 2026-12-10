// Shared constants used across the app.

export const APP_NAME = 'StudyVault';

// 25 MB upload limit per file (matches the client-side check).
export const MAX_FILE_SIZE = 25 * 1024 * 1024;

// File types accepted by the storage bucket.
export const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'image/jpeg',
  'image/png',
  'text/plain',
];

export const ALLOWED_EXTENSIONS = [
  '.pdf', '.doc', '.docx', '.ppt', '.pptx', '.jpg', '.jpeg', '.png', '.txt',
];

export function formatFileSize(bytes) {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / 1024 ** i).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

export function formatDate(dateString) {
  return new Date(dateString).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// Returns an error message if the file is not acceptable, otherwise null.
export function validateFile(file) {
  const ext = `.${file.name.split('.').pop().toLowerCase()}`;
  if (!ALLOWED_MIME_TYPES.includes(file.type) || !ALLOWED_EXTENSIONS.includes(ext)) {
    return `"${file.name}" has an unsupported type. Allowed: PDF, DOC, DOCX, PPT, PPTX, JPG, PNG, TXT.`;
  }
  if (file.size > MAX_FILE_SIZE) {
    return `"${file.name}" is too large. Maximum file size is 25 MB.`;
  }
  return null;
}
