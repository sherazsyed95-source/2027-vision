import { Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  AREA_COLOR_SWATCHES,
  AREA_ICON_OPTIONS,
  PRIORITY_OPTIONS,
  type AreaIconKey,
  type FocusAreaRecord,
  type Priority,
} from '../types';
import { AreaIcon } from './AreaIcon';

interface AreaModalProps {
  isOpen: boolean;
  editingArea: FocusAreaRecord | null;
  onClose: () => void;
  onSave: (
    data: Omit<FocusAreaRecord, 'id' | 'updatedAt' | 'deleted'>,
    existingId?: string
  ) => void;
  onDelete?: (area: FocusAreaRecord) => void;
}

export function AreaModal({
  isOpen,
  editingArea,
  onClose,
  onSave,
  onDelete,
}: AreaModalProps) {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState<AreaIconKey>('cpu');
  const [priority, setPriority] = useState<Priority>('HIGH');
  const [color, setColor] = useState(AREA_COLOR_SWATCHES[0]);
  const [targetSummary, setTargetSummary] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingArea) {
      setName(editingArea.name);
      setIcon(editingArea.icon);
      setPriority(editingArea.priority);
      setColor(editingArea.color);
      setTargetSummary(editingArea.targetSummary);
    } else {
      setName('');
      setIcon('target');
      setPriority('HIGH');
      setColor(AREA_COLOR_SWATCHES[0]);
      setTargetSummary('');
    }
  }, [isOpen, editingArea]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave(
      {
        name: name.trim(),
        icon,
        priority,
        color,
        targetSummary: targetSummary.trim(),
      },
      editingArea?.id
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <form
        onSubmit={handleSubmit}
        className="vision-card w-full sm:max-w-md max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-2xl p-5 sm:p-6 shadow-2xl"
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-700 sm:hidden" />
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-white">
            {editingArea ? 'Edit Focus Area' : 'New Focus Area'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <label className="block">
            <span className="text-xs font-medium text-slate-300">Area Name *</span>
            <input
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. AI & Machine Learning"
              className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/25"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-300">Priority</span>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-slate-950/90 px-3 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
              >
                {PRIORITY_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>

            <div>
              <span className="text-xs font-medium text-slate-300">Accent Color</span>
              <div className="mt-2 flex items-center gap-2">
                {AREA_COLOR_SWATCHES.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    onClick={() => setColor(swatch)}
                    style={{ backgroundColor: swatch }}
                    className={`h-7 w-7 rounded-full transition-transform ${
                      color === swatch
                        ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#0f1320]'
                        : 'opacity-70 hover:opacity-100'
                    }`}
                    aria-label={`Select color ${swatch}`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div>
            <span className="text-xs font-medium text-slate-300">Icon</span>
            <div className="mt-2 grid grid-cols-5 gap-2">
              {AREA_ICON_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setIcon(opt.key)}
                  className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-2.5 text-[10px] font-medium transition-colors ${
                    icon === opt.key
                      ? 'border-violet-500 bg-violet-500/15 text-white'
                      : 'border-slate-800 bg-slate-950/50 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  <AreaIcon icon={opt.key} className="h-4 w-4" />
                  <span>{opt.label.split(' ')[0]}</span>
                </button>
              ))}
            </div>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-slate-300">Annual Target Summary</span>
            <textarea
              rows={2}
              value={targetSummary}
              onChange={(e) => setTargetSummary(e.target.value)}
              placeholder="What does success in this focus area look like?"
              className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none resize-none"
            />
          </label>
        </div>

        <div className="mt-6 flex items-center justify-between gap-3 pt-4 border-t border-slate-800/80">
          {editingArea && onDelete ? (
            <button
              type="button"
              onClick={() => onDelete(editingArea)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 text-xs font-semibold text-red-300 hover:bg-red-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-xl border border-slate-700/80 bg-slate-900/70 px-4 text-sm font-medium text-slate-200 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[42px] rounded-xl vision-btn-primary px-5 text-sm font-semibold"
            >
              {editingArea ? 'Save Area' : 'Create Area'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
