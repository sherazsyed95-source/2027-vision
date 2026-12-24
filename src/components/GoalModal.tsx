import { Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  PRIORITY_OPTIONS,
  QUARTERS,
  STATUS_OPTIONS,
  type FocusAreaRecord,
  type GoalRecord,
  type GoalStatus,
  type Priority,
  type Quarter,
} from '../types';

interface GoalModalProps {
  isOpen: boolean;
  editingGoal: GoalRecord | null;
  areas: FocusAreaRecord[];
  defaultYear: number;
  defaultQuarter: Quarter;
  defaultArea?: string;
  onClose: () => void;
  onSave: (
    data: Omit<GoalRecord, 'id' | 'updatedAt' | 'deleted' | 'version'>,
    existingId?: string
  ) => void;
  onDelete?: (goal: GoalRecord) => void;
}

export function GoalModal({
  isOpen,
  editingGoal,
  areas,
  defaultYear,
  defaultQuarter,
  defaultArea,
  onClose,
  onSave,
  onDelete,
}: GoalModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [area, setArea] = useState('');
  const [year, setYear] = useState(defaultYear);
  const [quarter, setQuarter] = useState<Quarter>(defaultQuarter);
  const [priority, setPriority] = useState<Priority>('MEDIUM');
  const [status, setStatus] = useState<GoalStatus>('Active');
  const [progress, setProgress] = useState(0);
  const [targetDate, setTargetDate] = useState('');
  const [tasksDone, setTasksDone] = useState(0);
  const [tasksTotal, setTasksTotal] = useState(0);
  const [isTodayFocus, setIsTodayFocus] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingGoal) {
      setTitle(editingGoal.title);
      setDescription(editingGoal.description);
      setArea(editingGoal.area);
      setYear(editingGoal.year);
      setQuarter(editingGoal.quarter);
      setPriority(editingGoal.priority);
      setStatus(editingGoal.status);
      setProgress(editingGoal.progress);
      setTargetDate(editingGoal.targetDate);
      setTasksDone(editingGoal.tasksDone);
      setTasksTotal(editingGoal.tasksTotal);
      setIsTodayFocus(editingGoal.isTodayFocus);
    } else {
      setTitle('');
      setDescription('');
      setArea(defaultArea || areas[0]?.name || 'General');
      setYear(defaultYear);
      setQuarter(defaultQuarter);
      setPriority('HIGH');
      setStatus('Active');
      setProgress(0);
      setTargetDate('');
      setTasksDone(0);
      setTasksTotal(0);
      setIsTodayFocus(false);
    }
  }, [isOpen, editingGoal, areas, defaultYear, defaultQuarter, defaultArea]);

  if (!isOpen) return null;

  const handleProgressChange = (next: number) => {
    const clamped = Math.max(0, Math.min(100, next));
    setProgress(clamped);
    if (clamped >= 100) {
      setStatus('Completed');
    } else if (status === 'Completed' && clamped < 100) {
      setStatus('In Progress');
    } else if (clamped > 0 && status === 'Not Started') {
      setStatus('In Progress');
    }
  };

  const handleTasksChange = (done: number, total: number) => {
    const safeTotal = Math.max(0, total);
    const safeDone = Math.max(0, safeTotal > 0 ? Math.min(done, safeTotal) : done);
    setTasksDone(safeDone);
    setTasksTotal(safeTotal);
    if (safeTotal > 0) {
      handleProgressChange(Math.round((safeDone / safeTotal) * 100));
    }
  };

  const handleStatusChange = (next: GoalStatus) => {
    setStatus(next);
    if (next === 'Completed') {
      setProgress(100);
      if (tasksTotal > 0) setTasksDone(tasksTotal);
    } else if (next === 'Not Started') {
      setProgress(0);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave(
      {
        title: title.trim(),
        description: description.trim(),
        area: area.trim() || 'General',
        year,
        quarter,
        priority,
        status,
        progress,
        targetDate,
        tasksDone,
        tasksTotal,
        isTodayFocus,
      },
      editingGoal?.id
    );
  };

  const areaOptions = Array.from(
    new Set([
      ...areas.map((a) => a.name),
      ...(area ? [area] : []),
      'General',
    ])
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <form
        onSubmit={handleSubmit}
        className="vision-card w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-2xl p-5 sm:p-6 shadow-2xl"
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-700 sm:hidden" />

        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-white">
            {editingGoal ? 'Edit Goal' : 'New Goal'}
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
            <span className="text-xs font-medium text-slate-300">Goal Title *</span>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Complete System Design Portfolio"
              className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/25"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-300">Description / Notes</span>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Key milestones, outcomes, or context…"
              className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/25 resize-none"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-300">Focus Area</span>
              <select
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-slate-950/90 px-3 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
              >
                {areaOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>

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
          </div>

          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-300">Year</span>
              <select
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-slate-950/90 px-3 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
              >
                {[2026, 2027, 2028, 2029, 2030].map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-300">Quarter</span>
              <select
                value={quarter}
                onChange={(e) => setQuarter(e.target.value as Quarter)}
                className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-slate-950/90 px-3 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
              >
                {QUARTERS.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.label} ({q.months})
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-300">Status</span>
              <select
                value={status}
                onChange={(e) => handleStatusChange(e.target.value as GoalStatus)}
                className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-slate-950/90 px-3 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Progress slider */}
          <div className="rounded-xl border border-slate-800/80 bg-slate-950/50 p-3.5">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-medium text-slate-300">Progress</span>
              <span className="font-mono font-semibold text-sky-300 tabular-nums">
                {progress}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={progress}
              onChange={(e) => handleProgressChange(Number(e.target.value))}
              className="w-full accent-violet-500"
            />
          </div>

          {/* Subtasks & Target date */}
          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-300">Tasks Done</span>
              <input
                type="number"
                min={0}
                value={tasksDone}
                onChange={(e) => handleTasksChange(Number(e.target.value), tasksTotal)}
                className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-3 py-2 text-sm text-white tabular-nums focus:border-violet-500 focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-300">Tasks Total</span>
              <input
                type="number"
                min={0}
                value={tasksTotal}
                onChange={(e) => handleTasksChange(tasksDone, Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-3 py-2 text-sm text-white tabular-nums focus:border-violet-500 focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-300">Target Date</span>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-2.5 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
              />
            </label>
          </div>

          <label className="flex items-center gap-2.5 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={isTodayFocus}
              onChange={(e) => setIsTodayFocus(e.target.checked)}
              className="h-4 w-4 rounded border-slate-600 bg-slate-900 accent-violet-500"
            />
            <span className="text-xs text-slate-300">
              Pin as <span className="text-white font-medium">Today's Focus</span> on
              Dashboard & Lock Screen
            </span>
          </label>
        </div>

        <div className="mt-6 flex items-center justify-between gap-3 pt-4 border-t border-slate-800/80">
          {editingGoal && onDelete ? (
            <button
              type="button"
              onClick={() => onDelete(editingGoal)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 text-xs font-semibold text-red-300 hover:bg-red-500/20 transition-colors"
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
              {editingGoal ? 'Save Changes' : 'Create Goal'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
