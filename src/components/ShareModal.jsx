import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Link2, Loader2, Trash2, X } from 'lucide-react';
import { createShareLink, getShareLink, revokeShareLink } from '@/services/fileService';

export default function ShareModal({ file, onClose }) {
  const [shareLink, setShareLink] = useState(null); // shared_links row or null
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false); // create / revoke in progress
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(null);
  const inputRef = useRef(null);

  const shareUrl = shareLink
    ? `${window.location.origin}/share/${shareLink.token}`
    : null;

  // Load existing link (if any) when modal opens
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const existing = await getShareLink(file.id);
        if (!cancelled) setShareLink(existing);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [file.id]);

  async function handleCreate() {
    setWorking(true);
    setError(null);
    try {
      const link = await createShareLink(file.id);
      setShareLink(link);
    } catch (err) {
      setError(err.message);
    } finally {
      setWorking(false);
    }
  }

  async function handleRevoke() {
    if (!window.confirm('Revoke this link? Anyone with it will no longer be able to access the file.')) return;
    setWorking(true);
    setError(null);
    try {
      await revokeShareLink(shareLink.id);
      setShareLink(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setWorking(false);
    }
  }

  async function handleCopy() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback: select the input so user can copy manually
      inputRef.current?.select();
    }
  }

  // Close on backdrop click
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
            <Link2 className="h-5 w-5 text-blue-600" />
            <h2 className="text-base font-semibold text-slate-800">Share File</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-4">
          <p className="text-sm text-slate-600 truncate">
            <span className="font-medium text-slate-800">{file.file_name}</span>
          </p>

          {loading ? (
            <div className="flex items-center gap-2 py-4 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              Checking for existing link...
            </div>
          ) : shareLink ? (
            /* Link exists — show it */
            <div className="space-y-3">
              <p className="text-xs text-slate-500">
                Anyone with this link can preview and download this file — no login needed.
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
                  {copied ? (
                    <><Check className="h-3.5 w-3.5" /> Copied!</>
                  ) : (
                    <><Copy className="h-3.5 w-3.5" /> Copy</>
                  )}
                </button>
              </div>
              <p className="text-xs text-slate-400">
                Created {new Date(shareLink.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              </p>
            </div>
          ) : (
            /* No link yet */
            <div className="space-y-3">
              <p className="text-sm text-slate-600">
                No share link exists for this file yet. Create one to let your friends access it without logging in.
              </p>
            </div>
          )}

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">{error}</p>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4">
          {shareLink ? (
            <button
              onClick={handleRevoke}
              disabled={working}
              className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 transition-colors"
            >
              {working ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              Revoke link
            </button>
          ) : (
            <span />
          )}

          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
            >
              Close
            </button>
            {!shareLink && (
              <button
                onClick={handleCreate}
                disabled={working}
                className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                {working ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link2 className="h-4 w-4" />}
                Create link
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
