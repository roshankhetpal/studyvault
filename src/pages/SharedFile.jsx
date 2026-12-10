import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Download, Eye, EyeOff, File, FileImage, FileText, Loader2, Minus, Plus, Presentation, RotateCcw, ShieldCheck } from 'lucide-react';
import { getSharedFileByToken } from '@/services/fileService';
import { formatFileSize, formatDate, APP_NAME } from '@/lib/constants';

const ZOOM_STEP = 25;
const ZOOM_MIN  = 25;
const ZOOM_MAX  = 400;
const clamp     = (z) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z));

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

// ── Zoom toolbar (shared by image + pdf viewers) ─────────────────────────────
function ZoomBar({ zoom, onZoomIn, onZoomOut, onReset }) {
  return (
    <div className="flex items-center justify-center gap-2 border-b border-slate-100 bg-white px-4 py-2">
      <button onClick={onZoomOut} disabled={zoom <= ZOOM_MIN} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 transition-colors" title="Zoom out">
        <Minus className="h-4 w-4" />
      </button>
      <span className="w-14 text-center text-xs font-medium text-slate-600 tabular-nums">{zoom}%</span>
      <button onClick={onZoomIn} disabled={zoom >= ZOOM_MAX} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 transition-colors" title="Zoom in">
        <Plus className="h-4 w-4" />
      </button>
      <div className="mx-1 h-4 w-px bg-slate-200" />
      <button onClick={onReset} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 transition-colors" title="Reset zoom">
        <RotateCcw className="h-4 w-4" />
      </button>
    </div>
  );
}

// ── Zoomable image viewer ────────────────────────────────────────────────────
function SharedImageViewer({ url, fileName }) {
  const [zoom, setZoom]         = useState(100);
  const [offset, setOffset]     = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStart    = useRef(null);
  const containerRef = useRef(null);

  const handleWheel = useCallback((e) => {
    e.preventDefault();
    setZoom((z) => clamp(z + (e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP)));
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [handleWheel]);

  useEffect(() => { if (zoom <= 100) setOffset({ x: 0, y: 0 }); }, [zoom]);

  return (
    <div className="flex flex-col overflow-hidden">
      <ZoomBar
        zoom={zoom}
        onZoomIn={()  => setZoom((z) => clamp(z + ZOOM_STEP))}
        onZoomOut={() => setZoom((z) => clamp(z - ZOOM_STEP))}
        onReset={() => { setZoom(100); setOffset({ x: 0, y: 0 }); }}
      />
      <div
        ref={containerRef}
        className="flex items-center justify-center overflow-hidden bg-slate-100 select-none"
        style={{
          minHeight: '300px',
          maxHeight: '65vh',
          cursor: zoom > 100 ? (dragging ? 'grabbing' : 'grab') : 'default',
        }}
        onMouseDown={(e) => {
          if (zoom <= 100) return;
          e.preventDefault();
          setDragging(true);
          dragStart.current = { x: e.clientX - offset.x, y: e.clientY - offset.y };
        }}
        onMouseMove={(e) => {
          if (!dragging || !dragStart.current) return;
          setOffset({ x: e.clientX - dragStart.current.x, y: e.clientY - dragStart.current.y });
        }}
        onMouseUp={() => setDragging(false)}
        onMouseLeave={() => setDragging(false)}
      >
        <img
          src={url}
          alt={fileName}
          draggable={false}
          style={{
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom / 100})`,
            transformOrigin: 'center center',
            transition: dragging ? 'none' : 'transform 0.15s ease',
            maxWidth: '100%',
            maxHeight: '65vh',
            objectFit: 'contain',
          }}
        />
      </div>
    </div>
  );
}

// ── Zoomable PDF viewer ──────────────────────────────────────────────────────
function SharedPdfViewer({ url, fileName }) {
  const [zoom, setZoom] = useState(100);
  return (
    <div className="flex flex-col overflow-hidden">
      <ZoomBar
        zoom={zoom}
        onZoomIn={()  => setZoom((z) => clamp(z + ZOOM_STEP))}
        onZoomOut={() => setZoom((z) => clamp(z - ZOOM_STEP))}
        onReset={() => setZoom(100)}
      />
      <iframe
        src={`${url}#zoom=${zoom}`}
        title={fileName}
        className="w-full border-0"
        style={{ height: '70vh' }}
      />
    </div>
  );
}

// ── Plain text viewer ────────────────────────────────────────────────────────
function TextContent({ url }) {
  const [text, setText] = useState(null);
  const [err, setErr]   = useState(null);

  useEffect(() => {
    fetch(url).then((r) => r.text()).then(setText).catch(() => setErr('Could not load text.'));
  }, [url]);

  if (err)   return <p className="p-4 text-xs text-red-500">{err}</p>;
  if (!text) return <div className="flex justify-center p-6"><Loader2 className="h-5 w-5 animate-spin text-slate-400" /></div>;
  return (
    <pre className="overflow-auto p-4 text-xs leading-relaxed text-slate-700 whitespace-pre-wrap font-mono max-h-96">
      {text}
    </pre>
  );
}

// ── Main page ────────────────────────────────────────────────────────────────
export default function SharedFile() {
  const { token } = useParams();
  const [data, setData]           = useState(null);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState(null);
  const [downloading, setDownloading] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const row = await getSharedFileByToken(token);
        if (!row) {
          setError('This link is invalid or has been revoked by the owner.');
        } else {
          setData(row);
        }
      } catch (err) {
        setError(err.message || 'Could not load the shared file.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [token]);

  async function handleDownload() {
    if (!data) return;
    setDownloading(true);
    try {
      const response = await fetch(data.signed_url);
      if (!response.ok) throw new Error('Download failed.');
      const blob = await response.blob();
      const url  = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href  = url;
      link.download = data.file_name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert(err.message || 'Download failed. Please try again.');
    } finally {
      setDownloading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex items-center gap-2 text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span className="text-sm">Loading shared file...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 px-4 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-red-500">
          <File className="h-7 w-7" />
        </div>
        <h1 className="text-lg font-semibold text-slate-800">Link not found</h1>
        <p className="max-w-sm text-sm text-slate-500">{error}</p>
        <Link to="/" className="mt-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors">
          Go to {APP_NAME}
        </Link>
      </div>
    );
  }

  const file       = data;
  const Icon       = iconFor(file.mime_type);
  const folderName = file.folder_name || 'My Files';
  const previewable = canPreview(file.mime_type);
  const isImage    = file.mime_type?.startsWith('image/');
  const isPdf      = file.mime_type === 'application/pdf';
  const isText     = file.mime_type === 'text/plain';

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white px-6 py-4">
        <Link to="/" className="text-sm font-bold text-blue-600 hover:text-blue-700">{APP_NAME}</Link>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-10 space-y-6">
        {/* File card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
          <div className="flex items-center gap-4">
            <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl ${colorFor(file.mime_type)}`}>
              <Icon className="h-7 w-7" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold text-slate-800" title={file.file_name}>
                {file.file_name}
              </h1>
              <p className="mt-0.5 text-xs text-slate-500">
                {formatFileSize(Number(file.file_size))} &middot; {folderName}
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-xs">
            <div>
              <dt className="text-slate-400">Shared on</dt>
              <dd className="mt-0.5 font-medium text-slate-700">{formatDate(file.shared_at)}</dd>
            </div>
            <div>
              <dt className="text-slate-400">File size</dt>
              <dd className="mt-0.5 font-medium text-slate-700">{formatFileSize(Number(file.file_size))}</dd>
            </div>
            <div>
              <dt className="text-slate-400">Type</dt>
              <dd className="mt-0.5 font-medium text-slate-700">{file.mime_type?.split('/')[1]?.toUpperCase() ?? 'File'}</dd>
            </div>
            <div>
              <dt className="text-slate-400">Folder</dt>
              <dd className="mt-0.5 font-medium text-slate-700 truncate">{folderName}</dd>
            </div>
          </dl>

          <div className="flex gap-3">
            {previewable && (
              <button
                onClick={() => setShowPreview((v) => !v)}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                {showPreview
                  ? <><EyeOff className="h-4 w-4" /> Hide preview</>
                  : <><Eye className="h-4 w-4" /> Preview file</>
                }
              </button>
            )}
            <button
              onClick={handleDownload}
              disabled={downloading}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 transition-colors"
            >
              {downloading
                ? <><Loader2 className="h-4 w-4 animate-spin" /> Preparing...</>
                : <><Download className="h-4 w-4" /> Download</>
              }
            </button>
          </div>
        </div>

        {/* Inline preview panel */}
        {showPreview && previewable && (
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="border-b border-slate-100 px-4 py-3">
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Preview</p>
            </div>
            {isImage && <SharedImageViewer url={file.signed_url} fileName={file.file_name} />}
            {isPdf   && <SharedPdfViewer   url={file.signed_url} fileName={file.file_name} />}
            {isText  && <TextContent url={file.signed_url} />}
          </div>
        )}

        <div className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5" />
          Shared securely via {APP_NAME} &middot; No account needed
        </div>
      </main>
    </div>
  );
}
