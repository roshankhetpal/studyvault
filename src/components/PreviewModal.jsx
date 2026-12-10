import { useEffect, useRef, useState, useCallback } from 'react';
import { Download, ExternalLink, File, FileText, Loader2, Minus, Plus, RotateCcw, X } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { formatFileSize } from '@/lib/constants';

async function fetchSignedUrl(storagePath) {
  const { data, error } = await supabase.storage
    .from('student-files')
    .createSignedUrl(storagePath, 60 * 60);
  if (error || !data) throw new Error('Could not generate preview link.');
  return data.signedUrl;
}

function canPreview(mime) {
  return mime?.startsWith('image/') || mime === 'application/pdf' || mime === 'text/plain';
}

const ZOOM_STEP = 25;
const ZOOM_MIN  = 25;
const ZOOM_MAX  = 400;

// ── Image viewer with zoom + pan ──────────────────────────────────────────────
function ImageViewer({ url, fileName }) {
  const [zoom, setZoom]       = useState(100);
  const [offset, setOffset]   = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef(null);
  const containerRef = useRef(null);

  const clampZoom = (z) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z));

  function resetView() {
    setZoom(100);
    setOffset({ x: 0, y: 0 });
  }

  // Mouse wheel zoom
  const handleWheel = useCallback((e) => {
    e.preventDefault();
    setZoom((z) => clampZoom(z + (e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP)));
    if (zoom <= 100) setOffset({ x: 0, y: 0 });
  }, [zoom]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [handleWheel]);

  // Drag to pan
  function onMouseDown(e) {
    if (zoom <= 100) return;
    e.preventDefault();
    setDragging(true);
    dragStart.current = { x: e.clientX - offset.x, y: e.clientY - offset.y };
  }
  function onMouseMove(e) {
    if (!dragging || !dragStart.current) return;
    setOffset({ x: e.clientX - dragStart.current.x, y: e.clientY - dragStart.current.y });
  }
  function onMouseUp() { setDragging(false); }

  // Reset pan when zooming back to 100%
  useEffect(() => { if (zoom <= 100) setOffset({ x: 0, y: 0 }); }, [zoom]);

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Zoom toolbar */}
      <div className="flex shrink-0 items-center justify-center gap-2 border-b border-slate-100 bg-white px-4 py-2">
        <button
          onClick={() => setZoom((z) => clampZoom(z - ZOOM_STEP))}
          disabled={zoom <= ZOOM_MIN}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 transition-colors"
          title="Zoom out"
        >
          <Minus className="h-4 w-4" />
        </button>
        <span className="w-14 text-center text-xs font-medium text-slate-600 tabular-nums">{zoom}%</span>
        <button
          onClick={() => setZoom((z) => clampZoom(z + ZOOM_STEP))}
          disabled={zoom >= ZOOM_MAX}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 transition-colors"
          title="Zoom in"
        >
          <Plus className="h-4 w-4" />
        </button>
        <div className="mx-1 h-4 w-px bg-slate-200" />
        <button
          onClick={resetView}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 transition-colors"
          title="Reset zoom"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>

      {/* Image canvas */}
      <div
        ref={containerRef}
        className="flex flex-1 items-center justify-center overflow-hidden bg-slate-100 min-h-0 select-none"
        style={{ cursor: zoom > 100 ? (dragging ? 'grabbing' : 'grab') : 'default' }}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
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
            userSelect: 'none',
          }}
        />
      </div>
    </div>
  );
}

// ── PDF viewer with zoom ──────────────────────────────────────────────────────
function PdfViewer({ url, fileName }) {
  const [zoom, setZoom] = useState(100);
  const clampZoom = (z) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z));

  // Append zoom to PDF.js URL fragment
  const src = `${url}#zoom=${zoom}`;

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Zoom toolbar */}
      <div className="flex shrink-0 items-center justify-center gap-2 border-b border-slate-100 bg-white px-4 py-2">
        <button
          onClick={() => setZoom((z) => clampZoom(z - ZOOM_STEP))}
          disabled={zoom <= ZOOM_MIN}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 transition-colors"
          title="Zoom out"
        >
          <Minus className="h-4 w-4" />
        </button>
        <span className="w-14 text-center text-xs font-medium text-slate-600 tabular-nums">{zoom}%</span>
        <button
          onClick={() => setZoom((z) => clampZoom(z + ZOOM_STEP))}
          disabled={zoom >= ZOOM_MAX}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 transition-colors"
          title="Zoom in"
        >
          <Plus className="h-4 w-4" />
        </button>
        <div className="mx-1 h-4 w-px bg-slate-200" />
        <button
          onClick={() => setZoom(100)}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 transition-colors"
          title="Reset zoom"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>
      <iframe src={src} title={fileName} className="flex-1 w-full border-0 min-h-0" style={{ height: '65vh' }} />
    </div>
  );
}

// ── Text preview ──────────────────────────────────────────────────────────────
function TextPreview({ url }) {
  const [text, setText] = useState(null);
  const [err, setErr]   = useState(null);
  const [fontSize, setFontSize] = useState(12);
  const clampFont = (s) => Math.min(28, Math.max(8, s));

  useEffect(() => {
    fetch(url).then((r) => r.text()).then(setText).catch(() => setErr('Could not load text content.'));
  }, [url]);

  if (err)   return <p className="p-6 text-sm text-red-500">{err}</p>;
  if (!text) return <div className="flex justify-center p-10"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>;

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex shrink-0 items-center justify-center gap-2 border-b border-slate-100 bg-white px-4 py-2">
        <button onClick={() => setFontSize((s) => clampFont(s - 2))} disabled={fontSize <= 8} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 transition-colors" title="Smaller text"><Minus className="h-4 w-4" /></button>
        <span className="w-14 text-center text-xs font-medium text-slate-600 tabular-nums">{fontSize}px</span>
        <button onClick={() => setFontSize((s) => clampFont(s + 2))} disabled={fontSize >= 28} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 transition-colors" title="Larger text"><Plus className="h-4 w-4" /></button>
        <div className="mx-1 h-4 w-px bg-slate-200" />
        <button onClick={() => setFontSize(12)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 transition-colors" title="Reset size"><RotateCcw className="h-4 w-4" /></button>
      </div>
      <pre className="flex-1 overflow-auto p-6 leading-relaxed text-slate-700 whitespace-pre-wrap font-mono" style={{ fontSize }}>
        {text}
      </pre>
    </div>
  );
}

// ── Main modal ────────────────────────────────────────────────────────────────
export default function PreviewModal({ file, signedUrl: propSignedUrl, onClose }) {
  const [url, setUrl]       = useState(propSignedUrl || null);
  const [loading, setLoading] = useState(!propSignedUrl);
  const [error, setError]   = useState(null);

  useEffect(() => {
    if (propSignedUrl) return;
    let cancelled = false;
    fetchSignedUrl(file.storage_path)
      .then((u) => { if (!cancelled) setUrl(u); })
      .catch((err) => { if (!cancelled) setError(err.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [file.storage_path, propSignedUrl]);

  function handleBackdrop(e) {
    if (e.target === e.currentTarget) onClose();
  }

  const isImage     = file.mime_type?.startsWith('image/');
  const isPdf       = file.mime_type === 'application/pdf';
  const isText      = file.mime_type === 'text/plain';
  const previewable = canPreview(file.mime_type);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={handleBackdrop}
    >
      <div className="flex w-full max-w-4xl flex-col rounded-2xl bg-white shadow-2xl overflow-hidden max-h-[90vh]">

        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-5 py-3 gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-800" title={file.file_name}>
              {file.file_name}
            </p>
            <p className="text-xs text-slate-400">{formatFileSize(Number(file.file_size))}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {url && (
              <a href={url} target="_blank" rel="noopener noreferrer" title="Open in new tab"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors">
                <ExternalLink className="h-4 w-4" />
              </a>
            )}
            {url && (
              <a href={url} download={file.file_name} title="Download"
                className="rounded-lg p-2 text-slate-500 hover:bg-blue-100 hover:text-blue-700 transition-colors">
                <Download className="h-4 w-4" />
              </a>
            )}
            <button onClick={onClose}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex flex-1 flex-col min-h-0 bg-slate-50">
          {loading ? (
            <div className="flex flex-col items-center gap-3 py-16 text-slate-400">
              <Loader2 className="h-8 w-8 animate-spin" />
              <p className="text-sm">Loading preview...</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center gap-3 py-16 text-slate-400">
              <File className="h-10 w-10" />
              <p className="text-sm text-red-500">{error}</p>
            </div>
          ) : !previewable ? (
            <div className="flex flex-col items-center gap-4 py-16 text-center px-6">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <FileText className="h-8 w-8" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-700">Preview not available</p>
                <p className="mt-1 text-xs text-slate-400">
                  {file.mime_type?.split('/')[1]?.toUpperCase()} files can't be previewed in the browser.
                </p>
              </div>
              {url && (
                <a href={url} download={file.file_name}
                  className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors">
                  <Download className="h-4 w-4" /> Download to view
                </a>
              )}
            </div>
          ) : isImage ? (
            <ImageViewer url={url} fileName={file.file_name} />
          ) : isPdf ? (
            <PdfViewer url={url} fileName={file.file_name} />
          ) : isText ? (
            <TextPreview url={url} />
          ) : null}
        </div>
      </div>
    </div>
  );
}
