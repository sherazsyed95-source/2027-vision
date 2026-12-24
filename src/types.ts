export type Quarter = 'Q1' | 'Q2' | 'Q3' | 'Q4';
export type Priority = 'HIGH' | 'MEDIUM' | 'LOW';
export type GoalStatus = 'Not Started' | 'Active' | 'In Progress' | 'Completed' | 'At Risk';
export type NavTab = 'dashboard' | 'areas' | 'quarters' | 'reviews' | 'settings';

export type AreaIconKey =
  | 'cpu'
  | 'briefcase'
  | 'wrench'
  | 'heart'
  | 'book'
  | 'wallet'
  | 'compass'
  | 'sparkles'
  | 'shield'
  | 'target';

export interface GoalRecord {
  id: string;
  title: string;
  description: string;
  area: string;
  year: number;
  quarter: Quarter;
  priority: Priority;
  status: GoalStatus;
  progress: number; // 0-100
  targetDate: string; // YYYY-MM-DD or ''
  tasksDone: number;
  tasksTotal: number;
  isTodayFocus: boolean;
  updatedAt: string; // ISO string
  deleted: boolean;
  version: number;
}

export interface FocusAreaRecord {
  id: string;
  name: string;
  icon: AreaIconKey;
  priority: Priority;
  targetSummary: string;
  color: string; // hex accent
  updatedAt: string;
  deleted: boolean;
}

export interface QuarterReviewRecord {
  id: string;
  year: number;
  quarter: Quarter;
  wins: string;
  challenges: string;
  lessons: string;
  nextFocus: string;
  rating: number; // 1-5
  updatedAt: string;
  deleted: boolean;
}

export interface ConfigRecord {
  key: string;
  value: string;
  updatedAt: string;
}

export interface VisionDataset {
  goals: GoalRecord[];
  areas: FocusAreaRecord[];
  reviews: QuarterReviewRecord[];
  config: ConfigRecord[];
}

export interface ConnectedSpreadsheet {
  id: string;
  title: string;
  url: string;
}

export type SyncStateKind = 'idle' | 'syncing' | 'synced' | 'offline' | 'conflict' | 'error';

export type ConflictEntityType = 'goal' | 'area' | 'review';

export interface SyncConflict {
  id: string;
  entityType: ConflictEntityType;
  label: string;
  localRecord: GoalRecord | FocusAreaRecord | QuarterReviewRecord;
  remoteRecord: GoalRecord | FocusAreaRecord | QuarterReviewRecord;
  detectedAt: string;
}

export interface SyncMetadata {
  status: SyncStateKind;
  lastSyncedAt: string | null;
  message: string | null;
  duplicateIdsResolved: number;
  newRowsImportedFromSheet: number;
}

export interface AppSettings {
  autoSyncIntervalSec: number; // 0 = manual, 15, 30, 60
  defaultYear: number;
  autoLockMinutes: number; // 0 = never, 1, 5, 15
}

export interface ConfirmDialogState {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'danger' | 'amber' | 'primary';
  onConfirm: () => void | Promise<void>;
}

export const QUARTERS: { id: Quarter; label: string; months: string }[] = [
  { id: 'Q1', label: 'Q1', months: 'Jan–Mar' },
  { id: 'Q2', label: 'Q2', months: 'Apr–Jun' },
  { id: 'Q3', label: 'Q3', months: 'Jul–Sep' },
  { id: 'Q4', label: 'Q4', months: 'Oct–Dec' },
];

export const STATUS_OPTIONS: GoalStatus[] = [
  'Not Started',
  'Active',
  'In Progress',
  'At Risk',
  'Completed',
];

export const PRIORITY_OPTIONS: Priority[] = ['HIGH', 'MEDIUM', 'LOW'];

export const AREA_ICON_OPTIONS: { key: AreaIconKey; label: string }[] = [
  { key: 'cpu', label: 'AI & Tech' },
  { key: 'briefcase', label: 'Career' },
  { key: 'wrench', label: 'Skills' },
  { key: 'heart', label: 'Health' },
  { key: 'book', label: 'Learning' },
  { key: 'wallet', label: 'Finance' },
  { key: 'compass', label: 'Life' },
  { key: 'shield', label: 'Security' },
  { key: 'target', label: 'Focus' },
  { key: 'sparkles', label: 'Creative' },
];

export const AREA_COLOR_SWATCHES = [
  '#8b5cf6', // Violet
  '#38bdf8', // Sky Cyan
  '#6366f1', // Indigo
  '#22c55e', // Emerald
  '#f59e0b', // Amber
  '#ef4444', // Coral
];
