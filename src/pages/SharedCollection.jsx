import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ChevronLeft, ChevronRight, Download, Eye, EyeOff, File, FileImage,
  FileText, Files, GalleryHorizontal, Loader2, Minus, Plus,
  Presentation, RotateCcw, ShieldCheck, X, ZoomIn, ZoomOut
} from 'lucide-react';
import { getFileCollectionByToken } from '@/services/fileService';
import { formatFileSize, formatDate, APP_NAME } from '@/lib/constants';

// ── Helpers ───────────────────────────────────────────────────────────────────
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
async function downloadFromUrl(url, fileName) {
  const res  = await fetch(url);
  if (!res.ok) throw new Error('Download failed.');
  const blob = await res.blob();
  const a    = document.createElement('a');
  a.href     = URL.createObjectURL(blob);
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(a.href);
}

// ── Zoom toolbar ──────────────────────────────────────────────────────────────
function ZoomBar({ zoom, onIn, onOut, onReset }) {
  return (
    <div className="flex items-center justify-center gap-2 border-b border-slate-100 bg-white px-4 py-2">
      <button onClick={onOut}   disabled={zoom <= ZOOM_MIN} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"><Minus className="h-4 w-4" /></button>
      <span className="w-14 text-center text-xs font-medium text-slate-600 tabular-nums">{zoom}%</span>
      <button onClick={onIn}    disabled={zoom >= ZOOM_MAX} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"><Plus className="h-4 w-4" /></button>
      <div className="mx-1 h-4 w-px bg-slate-200" />
      <button onClick={onReset} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"><RotateCcw className="h-4 w-4" /></button>
    </div>
  );
}

// ── Inline image viewer ───────────────────────────────────────────────────────
function ImageViewer({ url, fileName }) {
  const [zoom, setZoom]     = useState(100);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [drag, setDrag]     = useState(false);
  const dragStart = useRef(null);
  const ref       = useRef(null);
  const handleWheel = useCallback((e) => { e.preventDefault(); setZoom((z) => clamp(z + (e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP))); }, []);
  useEffect(() => { const el = ref.current; if (!el) return; el.addEventListener('wheel', handleWheel, { passive: false }); return () => el.removeEventListener('wheel', handleWheel); }, [handleWheel]);
  useEffect(() => { if (zoom <= 100) setOffset({ x: 0, y: 0 }); }, [zoom]);
  return (
    <div className="flex flex-col overflow-hidden">
      <ZoomBar zoom={zoom} onIn={() => setZoom((z) => clamp(z + ZOOM_STEP))} onOut={() => setZoom((z) => clamp(z - ZOOM_STEP))} onReset={() => { setZoom(100); setOffset({ x: 0, y: 0 }); }} />
      <div ref={ref} className="flex items-center justify-center overflow-hidden bg-slate-100 select-none" style={{ minHeight: 240, maxHeight: '60vh', cursor: zoom > 100 ? (drag ? 'grabbing' : 'grab') : 'default' }}
        onMouseDown={(e) => { if (zoom <= 100) return; e.preventDefault(); setDrag(true); dragStart.current = { x: e.clientX - offset.x, y: e.clientY - offset.y }; }}
        onMouseMove={(e) => { if (!drag || !dragStart.current) return; setOffset({ x: e.clientX - dragStart.current.x, y: e.clientY - dragStart.current.y }); }}
        onMouseUp={() => setDrag(false)} onMouseLeave={() => setDrag(false)}
      >
        <img src={url} alt={fileName} draggable={false}
          style={{ transform: `translate(${offset.x}px,${offset.y}px) scale(${zoom / 100})`, transformOrigin: 'center', transition: drag ? 'none' : 'transform 0.15s ease', maxWidth: '100%', maxHeight: '60vh', objectFit: 'contain' }} />
      </div>
    </div>
  );
}

// ── Inline PDF viewer ─────────────────────────────────────────────────────────
function PdfViewer({ url, fileName }) {
  const [zoom, setZoom] = useState(100);
  return (
    <div className="flex flex-col overflow-hidden">
      <ZoomBar zoom={zoom} onIn={() => setZoom((z) => clamp(z + ZOOM_STEP))} onOut={() => setZoom((z) => clamp(z - ZOOM_STEP))} onReset={() => setZoom(100)} />
      <iframe src={`${url}#zoom=${zoom}`} title={fileName} className="w-full border-0" style={{ height: '65vh' }} />
    </div>
  );
}

// ── Text viewer ───────────────────────────────────────────────────────────────
function TextViewer({ url }) {
  const [text, setText] = useState(null);
  useEffect(() => { fetch(url).then((r) => r.text()).then(setText).catch(() => setText('Could not load text.')); }, [url]);
  if (!text) return <div className="flex justify-center p-6"><Loader2 className="h-5 w-5 animate-spin text-slate-400" /></div>;
  return <pre className="overflow-auto p-4 text-xs leading-relaxed text-slate-700 whitespace-pre-wrap font-mono max-h-80">{text}</pre>;
}

// ── File row ──────────────────────────────────────────────────────────────────
function FileRow({ file, onSlideshow }) {
  const [downloading, setDownloading] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const Icon      = iconFor(file.mime_type);
  const prevable  = canPreview(file.mime_type);
  const isImage   = file.mime_type?.startsWith('image/');
  const isPdf     = file.mime_type === 'application/pdf';
  const isText    = file.mime_type === 'text/plain';

  async function handleDownload() {
    if (!file.signed_url) return alert('No download link for this file.');
    setDownloading(true);
    try { await downloadFromUrl(file.signed_url, file.file_name); }
    catch (e) { alert(e.message); }
    finally { setDownloading(false); }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50/60 transition-colors">
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${colorFor(file.mime_type)}`}>
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-slate-800" title={file.file_name}>{file.file_name}</p>
          <p className="text-xs text-slate-500">
            {formatFileSize(Number(file.file_size))}
            {file.created_at ? ` · ${formatDate(file.created_at)}` : ''}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {prevable && (
            <>
              <button onClick={() => onSlideshow()} title="Slideshow" className="rounded-lg p-2 text-slate-400 hover:bg-purple-100 hover:text-purple-700 transition-colors">
                <GalleryHorizontal className="h-4 w-4" />
              </button>
              <button onClick={() => setShowPreview((v) => !v)} title={showPreview ? 'Hide' : 'Preview'} className="rounded-lg p-2 text-slate-400 hover:bg-indigo-100 hover:text-indigo-700 transition-colors">
                {showPreview ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </>
          )}
          <button onClick={handleDownload} disabled={downloading} title="Download" className="rounded-lg p-2 text-slate-400 hover:bg-blue-100 hover:text-blue-700 disabled:opacity-50 transition-colors">
            {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          </button>
        </div>
      </div>
      {showPreview && prevable && (
        <div className="border-t border-slate-100">
          {isImage && <ImageViewer url={file.signed_url} fileName={file.file_name} />}
          {isPdf   && <PdfViewer   url={file.signed_url} fileName={file.file_name} />}
          {isText  && <TextViewer  url={file.signed_url} />}
        </div>
      )}
    </div>
  );
}

// ── Fullscreen slideshow ──────────────────────────────────────────────────────
function Slideshow({ files, startIndex, onClose }) {
  const slides  = files.filter((f) => canPreview(f.mime_type));
  const [idx, setIdx]   = useState(() => {
    const k = files[startIndex]?.file_id;
    const i = slides.findIndex((s) => s.file_id === k);
    return i >= 0 ? i : 0;
  });
  const [zoom, setZoom] = useState(100);
  const [dl, setDl]     = useState(false);
  const cur = slides[idx];

  const prev = useCallback(() => { setIdx((i) => (i - 1 + slides.length) % slides.length); setZoom(100); }, [slides.length]);
  const next = useCallback(() => { setIdx((i) => (i + 1) % slides.length); setZoom(100); }, [slides.length]);

  useEffect(() => {
    const fn = (e) => {
      if (e.key === 'ArrowLeft')  prev();
      if (e.key === 'ArrowRight') next();
      if (e.key === 'Escape')     onClose();
      if (e.key === '+' || e.key === '=') setZoom((z) => clamp(z + 25));
      if (e.key === '-')          setZoom((z) => clamp(z - 25));
    };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [prev, next, onClose]);

  if (!cur) return null;
  const isImg = cur.mime_type?.startsWith('image/');
  const isPdf = cur.mime_type === 'application/pdf';
  const isTxt = cur.mime_type === 'text/plain';

  async function handleDl() {
    setDl(true);
    try { await downloadFromUrl(cur.signed_url, cur.file_name); } catch {}
    finally { setDl(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/95">
      {/* Top bar */}
      <div className="flex shrink-0 items-center justify-between gap-4 px-5 py-3 bg-black/60 backdrop-blur">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">{cur.file_name}</p>
          <p className="text-xs text-white/50">{idx + 1} / {slides.length} · {formatFileSize(Number(cur.file_size))}</p>
        </div>
        <div className="flex items-center gap-1">
          {isImg && (
            <>
              <button onClick={() => setZoom((z) => clamp(z - 25))} disabled={zoom <= 25}  className="rounded-lg p-2 text-white/60 hover:bg-white/10 disabled:opacity-30"><ZoomOut className="h-4 w-4" /></button>
              <span className="w-12 text-center text-xs text-white/60 tabular-nums">{zoom}%</span>
              <button onClick={() => setZoom((z) => clamp(z + 25))} disabled={zoom >= 400} className="rounded-lg p-2 text-white/60 hover:bg-white/10 disabled:opacity-30"><ZoomIn className="h-4 w-4" /></button>
              <button onClick={() => setZoom(100)} className="rounded-lg p-2 text-white/60 hover:bg-white/10"><RotateCcw className="h-4 w-4" /></button>
              <div className="mx-1 h-4 w-px bg-white/20" />
            </>
          )}
          <button onClick={handleDl} disabled={dl} className="rounded-lg p-2 text-white/60 hover:bg-white/10 disabled:opacity-30">
            {dl ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          </button>
          <button onClick={onClose} className="rounded-lg p-2 text-white/60 hover:bg-white/10"><X className="h-4 w-4" /></button>
        </div>
      </div>

      {/* Slide */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden min-h-0">
        {slides.length > 1 && <button onClick={prev} className="absolute left-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/70"><ChevronLeft className="h-6 w-6" /></button>}
        <div className="flex h-full w-full items-center justify-center overflow-auto">
          {isImg && <img src={cur.signed_url} alt={cur.file_name} style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'center', transition: 'transform 0.15s', maxWidth: '100%', maxHeight: '80vh', objectFit: 'contain' }} />}
          {isPdf && <iframe src={`${cur.signed_url}#zoom=${zoom}`} title={cur.file_name} className="w-full border-0" style={{ height: '80vh' }} />}
          {isTxt && <TextViewer url={cur.signed_url} />}
        </div>
        {slides.length > 1 && <button onClick={next} className="absolute right-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/70"><ChevronRight className="h-6 w-6" /></button>}
      </div>

      {/* Thumbnails */}
      {slides.length > 1 && (
        <div className="flex shrink-0 items-center gap-2 overflow-x-auto px-4 py-3 bg-black/60 backdrop-blur">
          {slides.map((f, i) => (
            <button key={f.file_id} onClick={() => { setIdx(i); setZoom(100); }}
              className={`shrink-0 rounded-lg overflow-hidden border-2 transition-all ${i === idx ? 'border-blue-500 scale-105' : 'border-transparent opacity-50 hover:opacity-80'}`}>
              {f.mime_type?.startsWith('image/') ? (
                <img src={f.signed_url} alt={f.file_name} className="h-14 w-14 object-cover" />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center bg-slate-700 text-white/60 text-xs">{f.file_name.split('.').pop()?.toUpperCase()}</div>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function SharedCollection() {
  const { token } = useParams();
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);
  const [slideStart, setSlideStart]           = useState(null);
  const [downloadingAll, setDownloadingAll]   = useState(false);

  useEffect(() => {
    getFileCollectionByToken(token)
      .then((row) => { if (!row) setError('This link is invalid or has been revoked.'); else setData(row); })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token]);

  async function handleDownloadAll() {
    if (!data?.files?.length) return;
    setDownloadingAll(true);
    try {
      const JSZip = (await import('jszip')).default;
      const zip   = new JSZip();

      await Promise.all(data.files.map(async (file) => {
        if (!file.signed_url) return;
        try {
          const res  = await fetch(file.signed_url);
          if (!res.ok) return;
          const blob = await res.blob();
          zip.file(file.file_name, blob);
        } catch {}
      }));

      const content = await zip.generateAsync({ type: 'blob' });
      const url     = URL.createObjectURL(content);
      const a       = document.createElement('a');
      a.href        = url;
      a.download    = `${data.label || 'StudyVault'}_files.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      alert('Could not create ZIP. Please try again.');
    } finally {
      setDownloadingAll(false);
    }
  }

  if (loading) return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50">
      <div className="flex items-center gap-2 text-slate-500"><Loader2 className="h-5 w-5 animate-spin" /><span className="text-sm">Loading shared collection...</span></div>
    </div>
  );

  if (error) return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-red-500"><Files className="h-7 w-7" /></div>
      <h1 className="text-lg font-semibold text-slate-800">Collection not found</h1>
      <p className="max-w-sm text-sm text-slate-500">{error}</p>
      <Link to="/" className="mt-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors">Go to {APP_NAME}</Link>
    </div>
  );

  const files = data.files || [];
  const totalSize = files.reduce((s, f) => s + Number(f.file_size ?? 0), 0);
  const hasPreviewable = files.some((f) => canPreview(f.mime_type));

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white px-6 py-4">
        <Link to="/" className="text-sm font-bold text-blue-600 hover:text-blue-700">{APP_NAME}</Link>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-10 space-y-6">
        {/* Header card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Files className="h-7 w-7" />
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-lg font-bold text-slate-800">{data.label}</h1>
              <p className="mt-0.5 text-xs text-slate-500">
                {files.length} file{files.length !== 1 ? 's' : ''} · {formatFileSize(totalSize)} · Shared {formatDate(data.created_at)}
              </p>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-3 flex-wrap">
            {hasPreviewable && (
              <button onClick={() => setSlideStart(0)}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-purple-50 hover:border-purple-300 hover:text-purple-700 transition-colors">
                <GalleryHorizontal className="h-4 w-4" /> Slideshow
              </button>
            )}
            <button onClick={handleDownloadAll} disabled={downloadingAll}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 transition-colors">
              {downloadingAll
                ? <><Loader2 className="h-4 w-4 animate-spin" /> Downloading...</>
                : <><Download className="h-4 w-4" /> Download all ({files.length})</>
              }
            </button>
          </div>
        </div>

        {/* File list */}
        {files.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-12 text-center">
            <Files className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm text-slate-500">This collection has no files.</p>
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
          Shared securely via {APP_NAME} · No account needed
        </div>
      </main>

      {slideStart !== null && (
        <Slideshow files={files} startIndex={slideStart} onClose={() => setSlideStart(null)} />
      )}
    </div>
  );
}
