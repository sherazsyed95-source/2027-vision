import { AlertTriangle, FileSpreadsheet, Smartphone, X } from 'lucide-react';
import type { GoalRecord, SyncConflict } from '../types';

interface ConflictModalProps {
  conflicts: SyncConflict[];
  onClose: () => void;
  onResolve: (conflictId: string, choice: 'local' | 'remote') => void;
}

function summarizeRecord(conflict: SyncConflict, side: 'local' | 'remote'): string {
  const rec = side === 'local' ? conflict.localRecord : conflict.remoteRecord;
  if (conflict.entityType === 'goal') {
    const g = rec as GoalRecord;
    return `${g.quarter} · ${g.status} · ${g.progress}% · Priority: ${g.priority}`;
  }
  return `Updated ${new Date(rec.updatedAt).toLocaleString()}`;
}

export function ConflictModal({ conflicts, onClose, onResolve }: ConflictModalProps) {
  if (conflicts.length === 0) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="vision-card w-full max-w-xl max-h-[85dvh] overflow-y-auto p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                Resolve Sync Conflicts ({conflicts.length})
              </h2>
              <p className="text-xs text-slate-400">
                These records were edited simultaneously in both the app and Google Sheets.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-3">
          {conflicts.map((conflict) => (
            <div
              key={conflict.id}
              className="vision-card-amber p-4 space-y-3"
            >
              <div>
                <p className="text-xs text-amber-300 uppercase tracking-wide font-semibold">
                  {conflict.entityType}
                </p>
                <p className="font-display text-base font-semibold text-white">
                  {conflict.label}
                </p>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-700/70 bg-slate-950/70 p-3">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-violet-300">
                    <Smartphone className="h-3.5 w-3.5" />
                    App Version
                  </p>
                  <p className="mt-1 text-xs text-slate-300">
                    {summarizeRecord(conflict, 'local')}
                  </p>
                  <button
                    type="button"
                    onClick={() => onResolve(conflict.id, 'local')}
                    className="mt-3 w-full min-h-[36px] rounded-lg border border-violet-500/45 bg-violet-500/15 text-xs font-semibold text-violet-200 hover:bg-violet-500/25"
                  >
                    Keep App Version
                  </button>
                </div>

                <div className="rounded-xl border border-slate-700/70 bg-slate-950/70 p-3">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    Google Sheet Version
                  </p>
                  <p className="mt-1 text-xs text-slate-300">
                    {summarizeRecord(conflict, 'remote')}
                  </p>
                  <button
                    type="button"
                    onClick={() => onResolve(conflict.id, 'remote')}
                    className="mt-3 w-full min-h-[36px] rounded-lg border border-emerald-500/45 bg-emerald-500/15 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
                  >
                    Keep Sheet Version
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
