import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderOpen, Link2, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import DashboardLayout from '@/components/DashboardLayout';
import Alert from '@/components/Alert';
import CreateFolderModal from '@/components/CreateFolderModal';
import FolderShareModal from '@/components/FolderShareModal';
import RenameModal from '@/components/RenameModal';
import { createFolder, deleteFolder, getFolders, renameFolder } from '@/services/fileService';
import { formatDate } from '@/lib/constants';

export default function Folders() {
  const [folders, setFolders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showModal, setShowModal]       = useState(false);
  const [deletingId, setDeletingId]     = useState(null);
  const [sharingFolder, setSharingFolder] = useState(null);
  const [renamingFolder, setRenamingFolder] = useState(null);

  const load = useCallback(() => {
    getFolders()
      .then(setFolders)
      .catch((err) => setError(err.message || 'Could not load your folders.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreate(name) {
    const folder = await createFolder(name);
    setFolders((f) => [...f, folder]);
  }

  async function handleDelete(folder) {
    if (
      !window.confirm(
        `Delete folder "${folder.name}"? Files inside it will stay in My Files but will no longer be in this folder.`
      )
    ) {
      return;
    }
    setDeletingId(folder.id);
    setError(null);
    try {
      await deleteFolder(folder.id);
      setFolders((f) => f.filter((item) => item.id !== folder.id));
    } catch (err) {
      setError(err.message || 'Could not delete the folder. Please try again.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">Folders</h1>
            <p className="mt-1 text-sm text-slate-600">
              One folder per subject, one per semester - organise it your way.
            </p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="flex shrink-0 items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            New Folder
          </button>
        </div>

        {error && <Alert onClose={() => setError(null)}>{error}</Alert>}

        {loading ? (
          <div className="flex items-center gap-2 py-8 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading folders...
          </div>
        ) : folders.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-12 text-center">
            <FolderOpen className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm font-medium text-slate-700">Your shelf is empty</p>
            <p className="mt-1 text-sm text-slate-500">
              Create a folder for each subject and keep related files together.
            </p>
            <button
              onClick={() => setShowModal(true)}
              className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
            >
              Create your first folder
            </button>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {folders.map((folder) => (
              <div
                key={folder.id}
                className="group relative flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 transition-colors hover:border-blue-300 hover:bg-blue-50/40"
              >
                <Link
                  to={`/dashboard/folders/${folder.id}`}
                  className="flex min-w-0 flex-1 items-center gap-3"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                    <FolderOpen className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-800">{folder.name}</p>
                    <p className="text-xs text-slate-500">Created {formatDate(folder.created_at)}</p>
                  </div>
                </Link>
                <button
                  onClick={() => setSharingFolder(folder)}
                  title="Share folder"
                  className="shrink-0 rounded-lg p-2 text-slate-400 transition-colors hover:bg-green-100 hover:text-green-600"
                >
                  <Link2 className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setRenamingFolder(folder)}
                  title="Rename folder"
                  className="shrink-0 rounded-lg p-2 text-slate-400 transition-colors hover:bg-blue-100 hover:text-blue-600"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDelete(folder)}
                  disabled={deletingId === folder.id}
                  title="Delete folder"
                  className="shrink-0 rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-100 hover:text-red-600 disabled:opacity-50"
                >
                  {deletingId === folder.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                </button>
              </div>
            ))}
          </div>
        )}

        <CreateFolderModal open={showModal} onClose={() => setShowModal(false)} onCreate={handleCreate} />
        {sharingFolder && (
          <FolderShareModal folder={sharingFolder} onClose={() => setSharingFolder(null)} />
        )}
        {renamingFolder && (
          <RenameModal
            title="Rename Folder"
            currentName={renamingFolder.name}
            onRename={async (newName) => {
              await renameFolder(renamingFolder.id, newName);
              setFolders((f) =>
                f.map((folder) => folder.id === renamingFolder.id ? { ...folder, name: newName } : folder)
              );
            }}
            onClose={() => setRenamingFolder(null)}
          />
        )}
      </div>
    </DashboardLayout>
  );
}
