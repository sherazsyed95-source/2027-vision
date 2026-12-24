import { AlertTriangle, X } from 'lucide-react';
import type { ConfirmDialogState } from '../types';

interface ConfirmDialogProps {
  dialog: ConfirmDialogState | null;
  busy?: boolean;
  onCancel: () => void;
}

export function ConfirmDialog({ dialog, busy = false, onCancel }: ConfirmDialogProps) {
  if (!dialog?.isOpen) return null;

  const tone = dialog.tone ?? 'primary';
  const confirmClass =
    tone === 'danger'
      ? 'bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-900/30'
      : tone === 'amber'
        ? 'bg-amber-600 hover:bg-amber-500 text-white shadow-lg shadow-amber-900/30'
        : 'vision-btn-primary';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="vision-card w-full max-w-md p-6 shadow-2xl shadow-black/60">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div
              className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                tone === 'danger'
                  ? 'bg-red-500/15 text-red-400'
                  : tone === 'amber'
                    ? 'bg-amber-500/15 text-amber-400'
                    : 'bg-violet-500/15 text-violet-300'
              }`}
            >
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h3
                id="confirm-dialog-title"
                className="font-display text-lg font-semibold text-white"
              >
                {dialog.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                {dialog.description}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800/80 hover:text-white transition-colors"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="min-h-[42px] rounded-xl border border-slate-700/80 bg-slate-900/70 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            {dialog.cancelLabel ?? 'Cancel'}
          </button>
          <button
            type="button"
            onClick={() => void dialog.onConfirm()}
            disabled={busy}
            className={`min-h-[42px] rounded-xl px-5 py-2 text-sm font-semibold transition-all whitespace-nowrap shrink-0 disabled:opacity-60 ${confirmClass}`}
          >
            {busy ? 'Working…' : dialog.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
