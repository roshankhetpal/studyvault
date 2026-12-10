import { useEffect, useRef, useState } from 'react';
import { Loader2, Pencil, X } from 'lucide-react';

/**
 * Generic rename modal.
 * Props:
 *   title       — e.g. "Rename File" or "Rename Folder"
 *   currentName — pre-filled value
 *   onRename(newName) — async function called with the new name
 *   onClose     — called to close the modal
 */
export default function RenameModal({ title = 'Rename', currentName, onRename, onClose }) {
  const [name, setName]     = useState(currentName || '');
  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState(null);
  const inputRef            = useRef(null);

  // Auto-select the name text on open
  useEffect(() => {
    setTimeout(() => {
      inputRef.current?.select();
    }, 50);
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed)              return setError('Name cannot be empty.');
    if (trimmed === currentName) return onClose();

    setSaving(true);
    setError(null);
    try {
      await onRename(trimmed);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not rename. Please try again.');
    } finally {
      setSaving(false);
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
      <div className="w-full max-w-sm rounded-2xl bg-white shadow-xl">

        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <Pencil className="h-4 w-4 text-blue-600" />
            <h2 className="text-sm font-semibold text-slate-800">{title}</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="px-5 py-4 space-y-3">
          <input
            ref={inputRef}
            type="text"
            value={name}
            onChange={(e) => { setName(e.target.value); setError(null); }}
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
            placeholder="Enter new name"
            disabled={saving}
          />
          {error && <p className="text-xs text-red-600">{error}</p>}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !name.trim()}
              className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              {saving ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving...</> : 'Rename'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
