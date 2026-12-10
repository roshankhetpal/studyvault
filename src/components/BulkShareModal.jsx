import { useRef, useState } from 'react';
import { Check, Copy, Files, Loader2, Trash2, X } from 'lucide-react';
import { createFileCollection } from '@/services/fileService';
import { formatFileSize } from '@/lib/constants';

export default function BulkShareModal({ files, onClose }) {
  const [shareLink, setShareLink] = useState(null); // full collection row
  const [loading, setLoading]     = useState(false);
  const [copied, setCopied]       = useState(false);
  const [error, setError]         = useState(null);
  const [label, setLabel]         = useState('Shared Files');
  const inputRef                  = useRef(null);

  const shareUrl = shareLink
    ? `${window.location.origin}/share/collection/${shareLink.token}`
    : null;

  const totalSize = files.reduce((sum, f) => sum + Number(f.file_size ?? 0), 0);

  async function handleCreate() {
    setLoading(true);
    setError(null);
    try {
      const collection = await createFileCollection(files, label || 'Shared Files');
      setShareLink(collection);
    } catch (err) {
      setError(err.message || 'Could not create share link. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      inputRef.current?.select();
    }
  }

  function handleBackdrop(e) {
    if (e.target === e.currentTarget) onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={handleBackdrop}
    >
      <div className="w-full max-w-md rounded-2xl bg-white shadow-xl">

        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2">
            <Files className="h-5 w-5 text-blue-600" />
            <h2 className="text-base font-semibold text-slate-800">Share {files.length} file{files.length > 1 ? 's' : ''}</h2>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-4">

          {/* File list preview */}
          <div className="max-h-36 overflow-y-auto space-y-1 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
            {files.map((f) => (
              <div key={f.id} className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate text-slate-700 font-medium">{f.file_name}</span>
                <span className="shrink-0 text-slate-400">{formatFileSize(Number(f.file_size))}</span>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-500">
            {files.length} file{files.length > 1 ? 's' : ''} &middot; {formatFileSize(totalSize)} total
          </p>

          {!shareLink ? (
            /* Label input before creating */
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">Collection name (optional)</label>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g. Semester 5 Notes"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
              />
            </div>
          ) : (
            /* Share link display */
            <div className="space-y-3">
              <p className="text-xs text-slate-500">
                Anyone with this link can preview and download all {files.length} file{files.length > 1 ? 's' : ''} — no login needed.
              </p>
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                <input
                  ref={inputRef}
                  readOnly
                  value={shareUrl}
                  className="min-w-0 flex-1 bg-transparent text-xs text-slate-700 outline-none"
                  onFocus={(e) => e.target.select()}
                />
                <button
                  onClick={handleCopy}
                  className="flex shrink-0 items-center gap-1 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 transition-colors"
                >
                  {copied
                    ? <><Check className="h-3.5 w-3.5" /> Copied!</>
                    : <><Copy className="h-3.5 w-3.5" /> Copy</>
                  }
                </button>
              </div>
              <p className="text-xs text-slate-400">
                This link is permanent until you close this modal. Save it now.
              </p>
            </div>
          )}

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">{error}</p>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-6 py-4">
          <button
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
          >
            {shareLink ? 'Done' : 'Cancel'}
          </button>
          {!shareLink && (
            <button
              onClick={handleCreate}
              disabled={loading}
              className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              {loading
                ? <><Loader2 className="h-4 w-4 animate-spin" /> Generating...</>
                : <><Files className="h-4 w-4" /> Create share link</>
              }
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
