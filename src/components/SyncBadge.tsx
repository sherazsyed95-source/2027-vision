import { AlertTriangle, CheckCircle2, CloudOff, RefreshCw } from 'lucide-react';
import type { SyncMetadata } from '../types';

interface SyncBadgeProps {
  sync: SyncMetadata;
  onSyncClick?: () => void;
  compact?: boolean;
}

export function SyncBadge({ sync, onSyncClick, compact = false }: SyncBadgeProps) {
  const isSyncing = sync.status === 'syncing';
  const isSynced = sync.status === 'synced';
  const isOffline = sync.status === 'offline';
  const isConflict = sync.status === 'conflict';
  const isError = sync.status === 'error';

  const toneClass = isConflict
    ? 'border-amber-500/40 bg-amber-500/12 text-amber-300'
    : isError
      ? 'border-red-500/40 bg-red-500/12 text-red-300'
      : isOffline
        ? 'border-slate-600/50 bg-slate-800/70 text-slate-300'
        : isSyncing
          ? 'border-sky-500/40 bg-sky-500/12 text-sky-300'
          : isSynced
            ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-300'
            : 'border-slate-700/60 bg-slate-900/70 text-slate-300';

  const label = isSyncing
    ? 'Syncing…'
    : isConflict
      ? 'Conflict Detected'
      : isError
        ? 'Sync Error'
        : isOffline
          ? 'Offline'
          : isSynced
            ? compact
              ? 'Synced'
              : 'Google Sheets Synced'
            : 'Ready to Sync';

  const Icon = isConflict || isError
    ? AlertTriangle
    : isOffline
      ? CloudOff
      : isSyncing
        ? RefreshCw
        : CheckCircle2;

  return (
    <button
      type="button"
      onClick={onSyncClick}
      disabled={isSyncing}
      title={sync.message || 'Click to synchronize with Google Sheets'}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 hover:brightness-110 disabled:cursor-wait ${toneClass}`}
    >
      <Icon className={`h-3.5 w-3.5 shrink-0 ${isSyncing ? 'animate-spin' : ''}`} />
      <span>{label}</span>
    </button>
  );
}
