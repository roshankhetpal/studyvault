import { useCallback, useRef, useState } from 'react';
import { CheckCircle2, FileUp, Loader2, UploadCloud, XCircle } from 'lucide-react';
import { uploadFile } from '@/services/fileService';
import { validateFile, formatFileSize, MAX_FILE_SIZE } from '@/lib/constants';
import Alert from '@/components/Alert';

// One row in the per-file progress list
function FileRow({ name, status, progress, error }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-slate-100 bg-white px-3 py-2 text-xs">
      {status === 'done' && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />}
      {status === 'error' && <XCircle className="h-4 w-4 shrink-0 text-red-500" />}
      {status === 'uploading' && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-blue-500" />}
      {status === 'pending' && <FileUp className="h-4 w-4 shrink-0 text-slate-400" />}
      <span className="min-w-0 flex-1 truncate font-medium text-slate-700">{name}</span>
      {status === 'uploading' && (
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-200">
            <div className="h-full rounded-full bg-blue-500 transition-all duration-200" style={{ width: `${progress}%` }} />
          </div>
          <span className="tabular-nums text-slate-500">{progress}%</span>
        </div>
      )}
      {status === 'error' && <span className="shrink-0 text-red-500 max-w-[180px] truncate">{error}</span>}
      {status === 'done' && <span className="shrink-0 text-emerald-600">Done</span>}
    </div>
  );
}

export default function UploadBox({ folderId, folderName, onUploaded }) {
  const [dragOver, setDragOver]   = useState(false);
  const [queue, setQueue]         = useState([]); // [{ name, status, progress, error }]
  const [globalError, setGlobalError] = useState(null);
  const inputRef = useRef(null);

  const isUploading = queue.some((f) => f.status === 'uploading' || f.status === 'pending');

  const handleFiles = useCallback(
    async (fileList) => {
      setGlobalError(null);
      if (!fileList || fileList.length === 0) return;

      const files = Array.from(fileList);

      // Validate all — reject invalid ones immediately
      const rows = files.map((file) => {
        const validationError = validateFile(file);
        return {
          file,
          name: file.name,
          status: validationError ? 'error' : 'pending',
          progress: 0,
          error: validationError,
        };
      });

      setQueue(rows);

      // Upload valid files sequentially to avoid hammering storage
      for (let i = 0; i < rows.length; i++) {
        if (rows[i].status === 'error') continue;

        // Mark as uploading
        setQueue((q) => q.map((r, idx) => idx === i ? { ...r, status: 'uploading' } : r));

        try {
          const record = await uploadFile(rows[i].file, folderId, (pct) => {
            setQueue((q) => q.map((r, idx) => idx === i ? { ...r, progress: pct } : r));
          });
          setQueue((q) => q.map((r, idx) => idx === i ? { ...r, status: 'done', progress: 100 } : r));
          onUploaded(record);
        } catch (err) {
          setQueue((q) =>
            q.map((r, idx) => idx === i ? { ...r, status: 'error', error: err.message || 'Upload failed' } : r)
          );
        }
      }

      if (inputRef.current) inputRef.current.value = '';
    },
    [folderId, onUploaded]
  );

  const targetLabel = folderName ? `into "${folderName}"` : 'to My Files';

  return (
    <div className="space-y-3">
      {/* Drop zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); if (!isUploading) handleFiles(e.dataTransfer.files); }}
        onClick={() => !isUploading && inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click(); }}
        className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center cursor-pointer transition-colors ${
          dragOver ? 'border-blue-500 bg-blue-50' : 'border-slate-300 bg-white hover:border-blue-400 hover:bg-slate-50'
        } ${isUploading ? 'pointer-events-none opacity-80' : ''}`}
      >
        {isUploading
          ? <Loader2 className="h-9 w-9 text-blue-600 animate-spin mb-3" />
          : <UploadCloud className="h-9 w-9 text-slate-400 mb-3" />
        }
        <p className="text-sm font-medium text-slate-700">
          {isUploading ? `Uploading ${targetLabel}...` : 'Click to choose files or drag them here'}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          PDF, DOC, DOCX, PPT, PPTX, JPG, PNG, TXT — up to {formatFileSize(MAX_FILE_SIZE)} each &middot; multiple files supported
        </p>
        <input
          ref={inputRef}
          type="file"
          multiple
          className="hidden"
          accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png,.txt"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>

      {/* Per-file progress list */}
      {queue.length > 0 && (
        <div className="space-y-1.5">
          {queue.map((row, i) => (
            <FileRow key={i} name={row.name} status={row.status} progress={row.progress} error={row.error} />
          ))}
          {!isUploading && (
            <button
              onClick={() => setQueue([])}
              className="text-xs text-slate-400 hover:text-slate-600 transition-colors"
            >
              Clear
            </button>
          )}
        </div>
      )}

      {globalError && <Alert onClose={() => setGlobalError(null)}>{globalError}</Alert>}

      {!isUploading && queue.length === 0 && (
        <p className="flex items-center gap-1.5 text-xs text-slate-500">
          <FileUp className="h-3.5 w-3.5" />
          Files upload to your own private storage — only you can see them.
        </p>
      )}
    </div>
  );
}
