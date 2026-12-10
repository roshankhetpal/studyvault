import { useEffect, useMemo, useState } from 'react';
import { Download, Files, GalleryHorizontal, Loader2, Search, Trash2, CheckSquare, Square, Upload } from 'lucide-react';
import DashboardLayout from '@/components/DashboardLayout';
import FileCard from '@/components/FileCard';
import Alert from '@/components/Alert';
import GallerySlideshow from '@/components/GallerySlideshow';
import BulkShareModal from '@/components/BulkShareModal';
import { getAllFiles, deleteFile, uploadFile } from '@/services/fileService';
import { validateFile } from '@/lib/constants';
import { supabase } from '@/lib/supabaseClient';

export default function MyFiles() {
  const [files, setFiles]         = useState([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState(null);
  const [search, setSearch]       = useState('');
  const [slideStart, setSlideStart] = useState(null);

  // Bulk selection
  const [selected, setSelected]         = useState(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [bulkDownloading, setBulkDownloading] = useState(false);
  const [showBulkShare, setShowBulkShare]     = useState(false);

  useEffect(() => {
    getAllFiles()
      .then(setFiles)
      .catch((err) => setError(err.message || 'Could not load your files.'))
      .finally(() => setLoading(false));
  }, []);

  const results = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return files;
    return files.filter((file) => file.file_name.toLowerCase().includes(term));
  }, [files, search]);

  const hasPreviewable = results.some((f) =>
    f.mime_type?.startsWith('image/') || f.mime_type === 'application/pdf' || f.mime_type === 'text/plain'
  );

  // Clear selection when search changes
  function handleSearch(val) {
    setSearch(val);
    setSelected(new Set());
  }

  function toggleSelect(id) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  const allSelected = results.length > 0 && results.every((f) => selected.has(f.id));

  function toggleSelectAll() {
    if (allSelected) {
      setSelected(new Set());
    } else {
      setSelected(new Set(results.map((f) => f.id)));
    }
  }

  async function handleBulkDelete() {
    if (selected.size === 0) return;
    if (!window.confirm(`Delete ${selected.size} file${selected.size > 1 ? 's' : ''}? This cannot be undone.`)) return;

    setBulkDeleting(true);
    setError(null);
    const toDelete = results.filter((f) => selected.has(f.id));
    const errors = [];

    await Promise.all(
      toDelete.map(async (file) => {
        try {
          await deleteFile(file);
        } catch (err) {
          errors.push(file.file_name);
        }
      })
    );

    // Remove successfully deleted files
    const failedNames = new Set(errors);
    const failedIds   = new Set(toDelete.filter((f) => failedNames.has(f.file_name)).map((f) => f.id));
    setFiles((prev) => prev.filter((f) => !selected.has(f.id) || failedIds.has(f.id)));
    setSelected(new Set(failedIds));

    if (errors.length > 0) {
      setError(`Could not delete: ${errors.join(', ')}. The rest were removed.`);
    }
    setBulkDeleting(false);
  }

  // Bulk download — fetches all selected files and zips them
  async function handleBulkDownload() {
    if (selected.size === 0) return;
    setBulkDownloading(true);
    setError(null);
    const toDownload = results.filter((f) => selected.has(f.id));

    try {
      const JSZip = (await import('jszip')).default;
      const zip   = new JSZip();

      await Promise.all(toDownload.map(async (file) => {
        try {
          const { data, error } = await supabase.storage
            .from('student-files')
            .createSignedUrl(file.storage_path, 60);
          if (error || !data) return;
          const response = await fetch(data.signedUrl);
          if (!response.ok) return;
          const blob = await response.blob();
          zip.file(file.file_name, blob);
        } catch {
          // skip failed files
        }
      }));

      const content = await zip.generateAsync({ type: 'blob' });
      const url     = URL.createObjectURL(content);
      const link    = document.createElement('a');
      link.href     = url;
      link.download = `StudyVault_${toDownload.length}_files.zip`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError('Could not create ZIP file. Please try again.');
    } finally {
      setBulkDownloading(false);
    }
  }

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">My Files</h1>
            <p className="mt-1 text-sm text-slate-600">
              Everything you've uploaded, all in one list.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {/* Hidden file input */}
            <input
              id="myfiles-upload"
              type="file"
              multiple
              className="hidden"
              accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png,.txt"
              onChange={async (e) => {
                const fileList = Array.from(e.target.files || []);
                if (!fileList.length) return;
                for (const file of fileList) {
                  const err = validateFile(file);
                  if (err) continue;
                  try {
                    const record = await uploadFile(file, null, () => {});
                    setFiles((f) => [record, ...f]);
                  } catch {}
                }
                e.target.value = '';
              }}
            />
            <label
              htmlFor="myfiles-upload"
              className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 transition-colors"
            >
              <Upload className="h-4 w-4" />
              Upload
            </label>
            {!loading && hasPreviewable && (
              <button
                onClick={() => setSlideStart(0)}
                className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-purple-50 hover:border-purple-300 hover:text-purple-700 transition-colors"
              >
                <GalleryHorizontal className="h-4 w-4" />
                Slideshow
              </button>
            )}
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search files by name..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
          />
        </div>

        {/* Upload */}
        

        {error && <Alert onClose={() => setError(null)}>{error}</Alert>}

        {/* Bulk action bar */}
        {!loading && results.length > 0 && (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-2.5">
            <button
              onClick={toggleSelectAll}
              className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
            >
              {allSelected
                ? <CheckSquare className="h-4 w-4 text-blue-600" />
                : <Square className="h-4 w-4" />
              }
              {allSelected ? 'Deselect all' : `Select all (${results.length})`}
            </button>

            {selected.size > 0 && (
              <div className="flex items-center gap-2 flex-wrap">
                {/* Bulk Download */}
                <button
                  onClick={handleBulkDownload}
                  disabled={bulkDownloading || bulkDeleting}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 disabled:opacity-60 transition-colors"
                >
                  {bulkDownloading
                    ? <><Loader2 className="h-4 w-4 animate-spin" /> Downloading...</>
                    : <><Download className="h-4 w-4" /> Download {selected.size}</>
                  }
                </button>

                {/* Bulk Share */}
                <button
                  onClick={() => setShowBulkShare(true)}
                  disabled={bulkDeleting || bulkDownloading}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-green-50 hover:border-green-300 hover:text-green-700 disabled:opacity-60 transition-colors"
                >
                  <Files className="h-4 w-4" /> Share {selected.size}
                </button>

                {/* Bulk Delete */}
                <button
                  onClick={handleBulkDelete}
                  disabled={bulkDeleting || bulkDownloading}
                  className="flex items-center gap-2 rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60 transition-colors"
                >
                  {bulkDeleting
                    ? <><Loader2 className="h-4 w-4 animate-spin" /> Deleting...</>
                    : <><Trash2 className="h-4 w-4" /> Delete {selected.size}</>
                  }
                </button>
              </div>
            )}
          </div>
        )}

        {/* File list */}
        {loading ? (
          <div className="flex items-center gap-2 py-8 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading your files...
          </div>
        ) : results.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">
            {search
              ? `Nothing matches "${search}". Try a shorter or different word.`
              : 'Nothing here yet. Upload your first file from the dashboard - it takes seconds.'}
          </div>
        ) : (
          <div className="space-y-2">
            {results.map((file, i) => (
              <FileCard
                key={file.id}
                file={file}
                selected={selected.has(file.id)}
                onSelect={() => toggleSelect(file.id)}
                onDeleted={(id) => {
                  setFiles((f) => f.filter((f) => f.id !== id));
                  setSelected((prev) => { const next = new Set(prev); next.delete(id); return next; });
                }}
                onSlideshow={() => setSlideStart(i)}
              />
            ))}
          </div>
        )}

        {slideStart !== null && (
          <GallerySlideshow files={results} startIndex={slideStart} onClose={() => setSlideStart(null)} />
        )}

        {showBulkShare && (
          <BulkShareModal
            files={results.filter((f) => selected.has(f.id))}
            onClose={() => setShowBulkShare(false)}
          />
        )}
      </div>
    </DashboardLayout>
  );
}
