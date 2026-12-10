import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, FolderOpen, GalleryHorizontal, Link2, Loader2 } from 'lucide-react';
import DashboardLayout from '@/components/DashboardLayout';
import UploadBox from '@/components/UploadBox';
import FileCard from '@/components/FileCard';
import Alert from '@/components/Alert';
import FolderShareModal from '@/components/FolderShareModal';
import GallerySlideshow from '@/components/GallerySlideshow';
import { getFiles, getFolder } from '@/services/fileService';

export default function FolderView() {
  const { folderId } = useParams();
  const navigate = useNavigate();
  const [folder, setFolder] = useState(null);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showShare, setShowShare] = useState(false);
  const [slideStart, setSlideStart] = useState(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [folderData, filesData] = await Promise.all([
        getFolder(folderId),
        getFiles(folderId),
      ]);
      if (!folderData) {
        setError('This folder does not exist or belongs to another account.');
      }
      setFolder(folderData);
      setFiles(filesData);
    } catch (err) {
      setError(err.message || 'Could not load the files in this folder.');
    } finally {
      setLoading(false);
    }
  }, [folderId]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  function handleUploaded(record) {
    // The freshly created record has no folder name joined yet.
    setFiles((f) => [{ ...record, folder_name: folder?.name ?? record.folder_name }, ...f]);
  }

  function handleFileDeleted(id) {
    setFiles((f) => f.filter((file) => file.id !== id));
  }

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-4xl space-y-6">
        <div>
          <Link
            to="/dashboard/folders"
            className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to folders
          </Link>
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900">
                {folder ? folder.name : 'Folder'}
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                {loading
                  ? 'Loading this folder...'
                  : files.length === 0
                    ? 'This folder is empty - add your first file below.'
                    : `${files.length} file${files.length === 1 ? '' : 's'} kept here.`}
              </p>
            </div>
            {folder && (
              <div className="flex shrink-0 items-center gap-2">
                {files.some((f) => f.mime_type?.startsWith('image/') || f.mime_type === 'application/pdf' || f.mime_type === 'text/plain') && (
                  <button
                    onClick={() => setSlideStart(0)}
                    className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-purple-50 hover:border-purple-300 hover:text-purple-700 transition-colors"
                  >
                    <GalleryHorizontal className="h-4 w-4" />
                    Slideshow
                  </button>
                )}
                <button
                  onClick={() => setShowShare(true)}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-green-50 hover:border-green-300 hover:text-green-700 transition-colors"
                >
                  <Link2 className="h-4 w-4" />
                  Share folder
                </button>
              </div>
            )}
          </div>
        </div>

        {error && <Alert onClose={() => setError(null)}>{error}</Alert>}

        <UploadBox folderId={folderId} onUploaded={handleUploaded} />

        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
            Files in this folder
          </h2>
          {loading ? (
            <div className="flex items-center gap-2 py-4 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading files...
            </div>
          ) : files.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-10 text-center">
              <FolderOpen className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 text-sm text-slate-500">
                Nothing here yet. Upload a file above and it will be kept safe in this folder.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {files.map((file) => (
                <FileCard key={file.id} file={file} onDeleted={handleFileDeleted} />
              ))}
            </div>
          )}
        </section>

        {showShare && folder && (
          <FolderShareModal folder={folder} onClose={() => setShowShare(false)} />
        )}
        {slideStart !== null && (
          <GallerySlideshow files={files} startIndex={slideStart} onClose={() => setSlideStart(null)} />
        )}
      </div>
    </DashboardLayout>
  );
}
