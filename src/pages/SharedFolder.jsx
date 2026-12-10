import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Download, Eye, File, FileImage, FileText, FolderOpen, GalleryHorizontal, Loader2, Presentation, ShieldCheck } from 'lucide-react';
import { getSharedFolderByToken } from '@/services/fileService';
import { formatFileSize, formatDate, APP_NAME } from '@/lib/constants';
import GallerySlideshow from '@/components/GallerySlideshow';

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

function canPreview(mime) {
  return mime?.startsWith('image/') || mime === 'application/pdf' || mime === 'text/plain';
}

async function downloadFromUrl(signedUrl, fileName) {
  const response = await fetch(signedUrl);
  if (!response.ok) throw new Error('Download failed.');
  const blob = await response.blob();
  const url  = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

// ── File row ─────────────────────────────────────────────────────────────────
function FileRow({ file, onSlideshow }) {
  const [downloading, setDownloading] = useState(false);
  const Icon        = iconFor(file.mime_type);
  const previewable = canPreview(file.mime_type);

  async function handleDownload() {
    if (!file.signed_url) return alert('Download link not available for this file.');
    setDownloading(true);
    try {
      await downloadFromUrl(file.signed_url, file.file_name);
    } catch (err) {
      alert(err.message || 'Download failed.');
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50/60 transition-colors">
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${colorFor(file.mime_type)}`}>
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-slate-800" title={file.file_name}>
            {file.file_name}
          </p>
          <p className="text-xs text-slate-500">
            {formatFileSize(Number(file.file_size))}
            {file.created_at ? ` · ${formatDate(file.created_at)}` : ''}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {previewable && (
            <button
              onClick={onSlideshow}
              title="Preview in slideshow"
              className="rounded-lg p-2 text-slate-400 hover:bg-purple-100 hover:text-purple-700 transition-colors"
            >
              <Eye className="h-4 w-4" />
            </button>
          )}
          <button
            onClick={handleDownload}
            disabled={downloading}
            title="Download"
            className="rounded-lg p-2 text-slate-400 hover:bg-blue-100 hover:text-blue-700 disabled:opacity-50 transition-colors"
          >
            {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function SharedFolder() {
  const { token } = useParams();
  const [data, setData]             = useState(null);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState(null);
  const [slideStart, setSlideStart] = useState(null);

  useEffect(() => {
    async function load() {
      try {
        const row = await getSharedFolderByToken(token);
        if (!row) {
          setError('This link is invalid or has been revoked by the owner.');
        } else {
          setData(row);
        }
      } catch (err) {
        setError(err.message || 'Could not load the shared folder.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [token]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex items-center gap-2 text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span className="text-sm">Loading shared folder...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 px-4 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-red-500">
          <FolderOpen className="h-7 w-7" />
        </div>
        <h1 className="text-lg font-semibold text-slate-800">Folder not found</h1>
        <p className="max-w-sm text-sm text-slate-500">{error}</p>
        <Link to="/" className="mt-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors">
          Go to {APP_NAME}
        </Link>
      </div>
    );
  }

  const folder = data.folders;
  const files  = data.files || [];
  const hasPreviewable = files.some((f) => canPreview(f.mime_type));

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white px-6 py-4">
        <Link to="/" className="text-sm font-bold text-blue-600 hover:text-blue-700">{APP_NAME}</Link>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-10 space-y-6">
        {/* Folder header */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-500">
              <FolderOpen className="h-7 w-7" />
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-lg font-bold text-slate-800">{folder.name}</h1>
              <p className="mt-0.5 text-xs text-slate-500">
                {files.length} file{files.length === 1 ? '' : 's'} &middot; Shared {formatDate(data.created_at)}
              </p>
            </div>
            {hasPreviewable && (
              <button
                onClick={() => setSlideStart(0)}
                className="flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-purple-50 hover:border-purple-300 hover:text-purple-700 transition-colors"
              >
                <GalleryHorizontal className="h-4 w-4" />
                Slideshow
              </button>
            )}
          </div>
        </div>

        {/* File list */}
        {files.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-12 text-center">
            <FolderOpen className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm text-slate-500">This folder has no files yet.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {files.map((file, i) => (
              <FileRow key={file.file_id} file={file} onSlideshow={() => setSlideStart(i)} />
            ))}
          </div>
        )}

        <div className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5" />
          Shared securely via {APP_NAME} &middot; No account needed
        </div>
      </main>

      {/* Fullscreen slideshow */}
      {slideStart !== null && (
        <GallerySlideshow files={files} startIndex={slideStart} onClose={() => setSlideStart(null)} />
      )}
    </div>
  );
}
