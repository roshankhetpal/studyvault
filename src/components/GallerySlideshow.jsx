import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Loader2, X, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { formatFileSize } from '@/lib/constants';

function canSlide(mime) {
  return mime?.startsWith('image/') || mime === 'application/pdf' || mime === 'text/plain';
}

/** Normalise a file object from either source:
 *  - Dashboard DB row:   { id, file_name, mime_type, file_size, storage_path }
 *  - Shared folder JSON: { file_id, file_name, mime_type, file_size, signed_url }
 */
function normalise(f) {
  return {
    key:          f.file_id ?? f.id,
    file_name:    f.file_name,
    mime_type:    f.mime_type,
    file_size:    f.file_size,
    storage_path: f.storage_path ?? null,
    signed_url:   f.signed_url   ?? null,
  };
}

/** Fetch a 1-hour signed URL for private bucket files (dashboard). */
async function getSignedUrl(storagePath) {
  const { data, error } = await supabase.storage
    .from('student-files')
    .createSignedUrl(storagePath, 3600);
  if (error || !data) throw new Error('Could not generate preview URL.');
  return data.signedUrl;
}

async function downloadBlob(url, fileName) {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Download failed.');
  const blob  = await response.blob();
  const blobUrl = URL.createObjectURL(blob);
  const link  = document.createElement('a');
  link.href   = blobUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(blobUrl);
}

function TextSlide({ url }) {
  const [text, setText] = useState(null);
  useEffect(() => {
    fetch(url).then((r) => r.text()).then(setText).catch(() => setText('Could not load text.'));
  }, [url]);
  if (!text) return <div className="flex justify-center p-10"><Loader2 className="h-6 w-6 animate-spin text-white/50" /></div>;
  return <pre className="overflow-auto p-6 text-xs leading-relaxed text-white/80 whitespace-pre-wrap font-mono max-h-[65vh]">{text}</pre>;
}

/** One slide — resolves its own URL if not pre-signed. */
function Slide({ file, zoom }) {
  const [url, setUrl]     = useState(file.signed_url);
  const [loading, setLoading] = useState(!file.signed_url);
  const [err, setErr]     = useState(null);

  useEffect(() => {
    if (file.signed_url) { setUrl(file.signed_url); setLoading(false); return; }
    if (!file.storage_path) { setErr('No URL available.'); setLoading(false); return; }
    let cancelled = false;
    getSignedUrl(file.storage_path)
      .then((u) => { if (!cancelled) { setUrl(u); setLoading(false); } })
      .catch((e) => { if (!cancelled) { setErr(e.message); setLoading(false); } });
    return () => { cancelled = true; };
  }, [file.signed_url, file.storage_path]);

  if (loading) return <div className="flex justify-center p-10"><Loader2 className="h-8 w-8 animate-spin text-white/50" /></div>;
  if (err)     return <p className="text-white/60 text-sm text-center p-10">{err}</p>;

  const isImage = file.mime_type?.startsWith('image/');
  const isPdf   = file.mime_type === 'application/pdf';
  const isText  = file.mime_type === 'text/plain';

  if (isImage) return (
    <img
      src={url}
      alt={file.file_name}
      style={{
        transform: `scale(${zoom / 100})`,
        transformOrigin: 'center',
        transition: 'transform 0.15s ease',
        maxWidth: '100%',
        maxHeight: '80vh',
        objectFit: 'contain',
      }}
    />
  );
  if (isPdf) return (
    <iframe src={`${url}#zoom=${zoom}`} title={file.file_name} className="w-full border-0" style={{ height: '80vh' }} />
  );
  if (isText) return <TextSlide url={url} />;
  return null;
}

/** Thumbnail — resolves its own URL lazily (images only). */
function Thumb({ file, active, onClick }) {
  const [url, setUrl] = useState(file.signed_url);

  useEffect(() => {
    if (file.signed_url || !file.storage_path || !file.mime_type?.startsWith('image/')) return;
    getSignedUrl(file.storage_path).then(setUrl).catch(() => {});
  }, [file.signed_url, file.storage_path, file.mime_type]);

  return (
    <button
      onClick={onClick}
      className={`shrink-0 rounded-lg overflow-hidden border-2 transition-all ${
        active ? 'border-blue-500 scale-105' : 'border-transparent opacity-50 hover:opacity-80'
      }`}
    >
      {file.mime_type?.startsWith('image/') && url ? (
        <img src={url} alt={file.file_name} className="h-14 w-14 object-cover" />
      ) : (
        <div className="flex h-14 w-14 items-center justify-center bg-slate-700 text-white/60 text-xs text-center px-1 leading-tight">
          {file.file_name.split('.').pop()?.toUpperCase()}
        </div>
      )}
    </button>
  );
}

// ── Main slideshow ────────────────────────────────────────────────────────────
export default function GallerySlideshow({ files, startIndex = 0, onClose }) {
  const slides = files.filter((f) => canSlide(f.mime_type)).map(normalise);

  // Map startIndex from original files array to slides array
  const [index, setIndex] = useState(() => {
    const startFile = files[startIndex];
    if (!startFile) return 0;
    const key = startFile.file_id ?? startFile.id;
    const i = slides.findIndex((s) => s.key === key);
    return i >= 0 ? i : 0;
  });

  const [zoom, setZoom]           = useState(100);
  const [downloading, setDownloading] = useState(false);

  const current   = slides[index];
  const clampZoom = (z) => Math.min(400, Math.max(25, z));
  const isImage   = current?.mime_type?.startsWith('image/');

  const prev = useCallback(() => { setIndex((i) => (i - 1 + slides.length) % slides.length); setZoom(100); }, [slides.length]);
  const next = useCallback(() => { setIndex((i) => (i + 1) % slides.length); setZoom(100); }, [slides.length]);

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'ArrowLeft')           prev();
      if (e.key === 'ArrowRight')          next();
      if (e.key === 'Escape')              onClose();
      if (e.key === '+' || e.key === '=')  setZoom((z) => clampZoom(z + 25));
      if (e.key === '-')                   setZoom((z) => clampZoom(z - 25));
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [prev, next, onClose]);

  async function handleDownload() {
    if (!current) return;
    setDownloading(true);
    try {
      const url = current.signed_url || (current.storage_path ? await getSignedUrl(current.storage_path) : null);
      if (!url) throw new Error('No download URL available.');
      await downloadBlob(url, current.file_name);
    } catch (err) {
      alert(err.message);
    } finally {
      setDownloading(false);
    }
  }

  if (slides.length === 0) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/95">

      {/* Top bar */}
      <div className="flex shrink-0 items-center justify-between gap-4 px-5 py-3 bg-black/60 backdrop-blur">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white" title={current?.file_name}>
            {current?.file_name}
          </p>
          <p className="text-xs text-white/50">
            {index + 1} / {slides.length} &nbsp;&middot;&nbsp; {formatFileSize(Number(current?.file_size))}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {isImage && (
            <>
              <button onClick={() => setZoom((z) => clampZoom(z - 25))} disabled={zoom <= 25}  className="rounded-lg p-2 text-white/60 hover:bg-white/10 disabled:opacity-30 transition-colors"><ZoomOut className="h-4 w-4" /></button>
              <span className="w-12 text-center text-xs text-white/60 tabular-nums">{zoom}%</span>
              <button onClick={() => setZoom((z) => clampZoom(z + 25))} disabled={zoom >= 400} className="rounded-lg p-2 text-white/60 hover:bg-white/10 disabled:opacity-30 transition-colors"><ZoomIn className="h-4 w-4" /></button>
              <button onClick={() => setZoom(100)} className="rounded-lg p-2 text-white/60 hover:bg-white/10 transition-colors"><RotateCcw className="h-4 w-4" /></button>
              <div className="mx-1 h-4 w-px bg-white/20" />
            </>
          )}
          <button onClick={handleDownload} disabled={downloading} className="rounded-lg p-2 text-white/60 hover:bg-white/10 disabled:opacity-30 transition-colors">
            {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          </button>
          <button onClick={onClose} className="rounded-lg p-2 text-white/60 hover:bg-white/10 transition-colors"><X className="h-4 w-4" /></button>
        </div>
      </div>

      {/* Slide area */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden min-h-0">
        {slides.length > 1 && (
          <button onClick={prev} className="absolute left-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/70 transition-colors">
            <ChevronLeft className="h-6 w-6" />
          </button>
        )}

        <div className="flex h-full w-full items-center justify-center overflow-auto">
          {current && <Slide key={current.key} file={current} zoom={zoom} />}
        </div>

        {slides.length > 1 && (
          <button onClick={next} className="absolute right-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/70 transition-colors">
            <ChevronRight className="h-6 w-6" />
          </button>
        )}
      </div>

      {/* Thumbnail strip */}
      {slides.length > 1 && (
        <div className="flex shrink-0 items-center gap-2 overflow-x-auto px-4 py-3 bg-black/60 backdrop-blur">
          {slides.map((f, i) => (
            <Thumb key={f.key} file={f} active={i === index} onClick={() => { setIndex(i); setZoom(100); }} />
          ))}
        </div>
      )}
    </div>
  );
}
