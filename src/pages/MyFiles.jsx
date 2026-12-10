import { useEffect, useMemo, useState } from 'react';
import { GalleryHorizontal, Loader2, Search } from 'lucide-react';
import DashboardLayout from '@/components/DashboardLayout';
import FileCard from '@/components/FileCard';
import Alert from '@/components/Alert';
import GallerySlideshow from '@/components/GallerySlideshow';
import { getAllFiles } from '@/services/fileService';

export default function MyFiles() {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [slideStart, setSlideStart] = useState(null);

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

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">My Files</h1>
            <p className="mt-1 text-sm text-slate-600">
              Everything you've uploaded, all in one list.
            </p>
          </div>
          {!loading && hasPreviewable && (
            <button
              onClick={() => setSlideStart(0)}
              className="flex shrink-0 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-purple-50 hover:border-purple-300 hover:text-purple-700 transition-colors"
            >
              <GalleryHorizontal className="h-4 w-4" />
              Slideshow
            </button>
          )}
        </div>

        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search files by name..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
          />
        </div>

        {error && <Alert onClose={() => setError(null)}>{error}</Alert>}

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
                onDeleted={(id) => setFiles((f) => f.filter((file) => file.id !== id))}
                onSlideshow={() => setSlideStart(i)}
              />
            ))}
          </div>
        )}

        {slideStart !== null && (
          <GallerySlideshow files={results} startIndex={slideStart} onClose={() => setSlideStart(null)} />
        )}
      </div>
    </DashboardLayout>
  );
}
