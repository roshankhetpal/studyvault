import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderOpen, FolderPlus, Loader2, Search } from 'lucide-react';
import DashboardLayout from '@/components/DashboardLayout';
import UploadBox from '@/components/UploadBox';
import FileCard from '@/components/FileCard';
import Alert from '@/components/Alert';
import { useAuth } from '@/context/AuthContext';
import { getAllFiles, getFolders, createFolder } from '@/services/fileService';
import { formatFileSize, formatDate } from '@/lib/constants';

export default function Dashboard() {
  const { user } = useAuth();
  const [folders, setFolders] = useState([]);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    try {
      setError(null);
      const [foldersData, filesData] = await Promise.all([getFolders(), getAllFiles()]);
      setFolders(foldersData);
      setFiles(filesData);
    } catch (err) {
      setError(err.message || 'Could not load your files. Please refresh the page.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreateFolder(name) {
    const folder = await createFolder(name);
    setFolders((f) => [...f, folder]);
  }

  function handleUploaded(record) {
    setFiles((f) => [record, ...f]);
  }

  function handleFileDeleted(id) {
    setFiles((f) => f.filter((file) => file.id !== id));
  }

  const recentFiles = files.slice(0, 5);
  const term = search.trim().toLowerCase();
  const filteredFolders = folders.filter((folder) => folder.name.toLowerCase().includes(term));
  const filteredFiles = files.filter((file) => file.file_name.toLowerCase().includes(term));

  const totalSize = files.reduce((sum, file) => sum + Number(file.file_size), 0);

  const fullName = user?.user_metadata?.full_name || 'Student';
  const firstName = fullName.split(' ')[0];
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <DashboardLayout onCreateFolder={handleCreateFolder}>
      <div className="mx-auto max-w-5xl space-y-8">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {greeting}, {firstName}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {files.length === 0
              ? 'Your vault is empty for now - every file you upload will live here.'
              : `${files.length} file${files.length === 1 ? '' : 's'} (${formatFileSize(totalSize)}) across ${folders.length} folder${folders.length === 1 ? '' : 's'}.`}
          </p>
        </div>

        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search your files and folders by name..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
          />
        </div>

        {error && <Alert onClose={() => setError(null)}>{error}</Alert>}

        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
            Upload a file
          </h2>
          <UploadBox folderId={null} onUploaded={handleUploaded} />
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              Your folders
            </h2>
            <Link
              to="/dashboard/folders"
              className="text-sm font-medium text-blue-600 hover:text-blue-700"
            >
              View all
            </Link>
          </div>
          {loading ? (
            <div className="flex items-center gap-2 py-4 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading folders...
            </div>
          ) : filteredFolders.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-8 text-center text-sm text-slate-500">
              {search ? 'No folders match your search.' : (
                <>
                  No folders yet — like a shelf with no books.{' '}
                  <Link to="/dashboard/folders" className="font-medium text-blue-700 hover:text-blue-800">
                    Add your first one
                  </Link>
                </>
              )}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filteredFolders.slice(0, 6).map((folder) => (
                <Link
                  key={folder.id}
                  to={`/dashboard/folders/${folder.id}`}
                  className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 transition-colors hover:border-blue-300 hover:bg-blue-50/40"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                    <FolderOpen className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-800">{folder.name}</p>
                    <p className="text-xs text-slate-500">Created {formatDate(folder.created_at)}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              {search ? 'Search results' : 'Recent files'}
            </h2>
            <Link
              to="/dashboard/files"
              className="text-sm font-medium text-blue-600 hover:text-blue-700"
            >
              View all
            </Link>
          </div>
          {loading ? (
            <div className="flex items-center gap-2 py-4 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading files...
            </div>
          ) : filteredFiles.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-8 text-center text-sm text-slate-500">
              {search
                ? `Nothing matches "${search}". Check the spelling or try a shorter word.`
                : 'No files yet. Upload your first study material above - it takes seconds.'}
            </div>
          ) : (
            <div className="space-y-2">
              {(search ? filteredFiles : recentFiles).map((file) => (
                <FileCard key={file.id} file={file} onDeleted={handleFileDeleted} />
              ))}
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}
