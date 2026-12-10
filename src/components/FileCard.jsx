import { useState } from 'react';
import { CheckSquare, Download, Eye, FileImage, FileText, File, FolderOpen, Link2, Loader2, Pencil, Presentation, Square, Trash2 } from 'lucide-react';
import { downloadFile, deleteFile, renameFile } from '@/services/fileService';
import { formatFileSize, formatDate } from '@/lib/constants';
import { useAuth } from '@/context/AuthContext';
import ShareModal from '@/components/ShareModal';
import PreviewModal from '@/components/PreviewModal';
import RenameModal from '@/components/RenameModal';

function iconFor(mime) {
  if (mime === 'application/pdf') return FileText;
  if (mime?.startsWith('image/')) return FileImage;
  if (mime?.includes('powerpoint') || mime?.includes('presentation')) return Presentation;
  return File;
}

function colorFor(mime) {
  if (mime === 'application/pdf') return 'bg-red-50 text-red-600';
  if (mime?.startsWith('image/')) return 'bg-emerald-50 text-emerald-600';
  if (mime?.includes('word')) return 'bg-blue-50 text-blue-600';
  if (mime?.includes('powerpoint') || mime?.includes('presentation')) return 'bg-amber-50 text-amber-600';
  return 'bg-slate-100 text-slate-600';
}

// Human-readable type label shown under the file name.
function typeLabelFor(mime) {
  const labels = {
    'application/pdf': 'PDF document',
    'application/msword': 'DOC document',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'DOCX document',
    'application/vnd.ms-powerpoint': 'PPT presentation',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'PPTX presentation',
    'image/jpeg': 'JPG image',
    'image/png': 'PNG image',
    'text/plain': 'TXT file',
  };
  return labels[mime] || mime || 'File';
}

// One file row: icon, name, meta, download and delete actions.
export default function FileCard({ file, onDeleted, onSlideshow, selected = false, onSelect }) {
  const [downloading, setDownloading] = useState(false);
  const [deleting, setDeleting]       = useState(false);
  const [error, setError]             = useState(null);
  const [showShare, setShowShare]     = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [showRename, setShowRename]   = useState(false);
  const [displayName, setDisplayName] = useState(file.file_name);
  const { user } = useAuth();

  const Icon = iconFor(file.mime_type);
  const typeLabel = typeLabelFor(file.mime_type);

  async function handleDownload() {
    setDownloading(true);
    setError(null);
    try {
      await downloadFile(file);
    } catch (err) {
      setError(err.message || 'Download failed. Please try again.');
    } finally {
      setDownloading(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Delete "${file.file_name}"? This cannot be undone.`)) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteFile(file);
      onDeleted(file.id);
    } catch (err) {
      setError(err.message || 'Could not delete the file. Please try again.');
      setDeleting(false);
    }
  }

  return (
    <div className={`group flex items-center gap-3 rounded-lg border bg-white px-4 py-3 transition-colors ${
      selected
        ? 'border-blue-400 bg-blue-50/60'
        : 'border-slate-200 hover:border-blue-300 hover:bg-blue-50/40'
    }`}>
      {/* Checkbox */}
      {onSelect && (
        <button
          onClick={onSelect}
          className="shrink-0 text-slate-400 hover:text-blue-600 transition-colors"
          title={selected ? 'Deselect' : 'Select'}
        >
          {selected
            ? <CheckSquare className="h-4 w-4 text-blue-600" />
            : <Square className="h-4 w-4" />
          }
        </button>
      )}
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${colorFor(file.mime_type)}`}>
        <Icon className="h-5 w-5" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-slate-800" title={displayName}>
          {displayName}
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500">
          <span>{typeLabel}</span>
          <span>&middot;</span>
          <span>{formatFileSize(Number(file.file_size))}</span>
          <span>&middot;</span>
          <span>{formatDate(file.created_at)}</span>
          <span>&middot;</span>
          <span className="inline-flex items-center gap-1">
            <FolderOpen className="h-3 w-3" />
            {file.folder_name || 'My Files'}
          </span>
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <button
          onClick={() => onSlideshow ? onSlideshow() : setShowPreview(true)}
          disabled={downloading || deleting || user?.id !== file.user_id}
          title="Preview"
          className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-purple-100 hover:text-purple-700 disabled:opacity-50"
        >
          <Eye className="h-4 w-4" />
        </button>
        <button
          onClick={() => setShowRename(true)}
          disabled={downloading || deleting || user?.id !== file.user_id}
          title="Rename"
          className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-blue-100 hover:text-blue-700 disabled:opacity-50"
        >
          <Pencil className="h-4 w-4" />
        </button>
        <button
          onClick={() => setShowShare(true)}
          disabled={downloading || deleting || user?.id !== file.user_id}
          title="Share"
          className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-green-100 hover:text-green-700 disabled:opacity-50"
        >
          <Link2 className="h-4 w-4" />
        </button>
        <button
          onClick={handleDownload}
          disabled={downloading || deleting || user?.id !== file.user_id}
          title="Download"
          className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-blue-100 hover:text-blue-700 disabled:opacity-50"
        >
          {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
        </button>
        <button
          onClick={handleDelete}
          disabled={downloading || deleting || user?.id !== file.user_id}
          title="Delete"
          className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-red-100 hover:text-red-700 disabled:opacity-50"
        >
          {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
        </button>
      </div>

      {error && <p className="w-full text-xs text-red-600">{error}</p>}

      {showShare   && <ShareModal   file={{ ...file, file_name: displayName }} onClose={() => setShowShare(false)} />}
      {showPreview && <PreviewModal file={{ ...file, file_name: displayName }} onClose={() => setShowPreview(false)} />}
      {showRename  && (
        <RenameModal
          title="Rename File"
          currentName={displayName}
          onRename={async (newName) => {
            await renameFile(file.id, newName);
            setDisplayName(newName);
          }}
          onClose={() => setShowRename(false)}
        />
      )}
    </div>
  );
}
