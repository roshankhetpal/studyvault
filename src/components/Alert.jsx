import { useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

// One component for success and error messages across forms and pages.
export default function Alert({ type = 'error', children, onClose }) {
  const isError = type === 'error';
  const [hidden, setHidden] = useState(false);

  if (hidden || !children) return null;

  return (
    <div
      role="alert"
      className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-sm ${
        isError
          ? 'border-red-200 bg-red-50 text-red-700'
          : 'border-emerald-200 bg-emerald-50 text-emerald-700'
      }`}
    >
      {isError ? (
        <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
      ) : (
        <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
      )}
      <span className="flex-1 leading-relaxed">{children}</span>
      {onClose && (
        <button
          type="button"
          onClick={() => setHidden(true)}
          className="shrink-0 opacity-60 hover:opacity-100 transition-opacity"
          aria-label="Dismiss message"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
