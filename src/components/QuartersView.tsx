import {
  AlertTriangle,
  ArrowRight,
  Check,
  Edit3,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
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
import { AreaIcon } from './AreaIcon';
import { ProgressRing } from './ProgressRing';

interface QuartersViewProps {
  year: number;
  selectedQuarter: Quarter;
  areaFilter: string;
  goals: GoalRecord[];
  areas: FocusAreaRecord[];
  onQuarterChange: (quarter: Quarter) => void;
  onAreaFilterChange: (area: string) => void;
  onAddGoal: (defaultArea?: string) => void;
  onEditGoal: (goal: GoalRecord) => void;
  onToggleComplete: (goal: GoalRecord) => void;
  onDeleteGoal: (goal: GoalRecord) => void;
  onCarryForward: (goal: GoalRecord, nextQuarter: Quarter) => void;
}

function getNextQuarter(q: Quarter): Quarter {
  if (q === 'Q1') return 'Q2';
  if (q === 'Q2') return 'Q3';
  if (q === 'Q3') return 'Q4';
  return 'Q1';
}

function getDaysLeftInQuarter(year: number, quarter: Quarter): number {
  const endMonth = quarter === 'Q1' ? 2 : quarter === 'Q2' ? 5 : quarter === 'Q3' ? 8 : 11;
  const endDay = quarter === 'Q1' || quarter === 'Q4' ? 31 : 30;
  const endDate = new Date(year, endMonth, endDay, 23, 59, 59);
  const diff = Math.ceil((endDate.getTime() - Date.now()) / 86400000);
  return Math.max(0, diff);
}

export function QuartersView({
  year,
  selectedQuarter,
  areaFilter,
  goals,
  areas,
  onQuarterChange,
  onAreaFilterChange,
  onAddGoal,
  onEditGoal,
  onToggleComplete,
  onDeleteGoal,
  onCarryForward,
}: QuartersViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<GoalStatus | 'ALL'>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<Priority | 'ALL'>('ALL');

  const quarterGoals = useMemo(
    () =>
      goals.filter(
        (g) => !g.deleted && g.year === year && g.quarter === selectedQuarter
      ),
    [goals, year, selectedQuarter]
  );

  const filteredGoals = useMemo(() => {
    const q = search.trim().toLowerCase();
    return quarterGoals.filter((g) => {
      if (areaFilter !== 'ALL' && g.area !== areaFilter) return false;
      if (statusFilter !== 'ALL' && g.status !== statusFilter) return false;
      if (priorityFilter !== 'ALL' && g.priority !== priorityFilter) return false;
      if (
        q &&
        !g.title.toLowerCase().includes(q) &&
        !g.description.toLowerCase().includes(q) &&
        !g.area.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [quarterGoals, areaFilter, statusFilter, priorityFilter, search]);

  const completedCount = quarterGoals.filter(
    (g) => g.status === 'Completed' || g.progress >= 100
  ).length;
  const momentumPercent =
    quarterGoals.length > 0
      ? Math.round(
          quarterGoals.reduce((sum, g) => sum + g.progress, 0) / quarterGoals.length
        )
      : 0;
  const daysLeft = getDaysLeftInQuarter(year, selectedQuarter);

  // Group goals by Focus Area
  const grouped = useMemo(() => {
    const map = new Map<string, GoalRecord[]>();
    for (const goal of filteredGoals) {
      const list = map.get(goal.area) ?? [];
      list.push(goal);
      map.set(goal.area, list);
    }
    return Array.from(map.entries());
  }, [filteredGoals]);

  const areaOptions = Array.from(
    new Set([
      ...areas.filter((a) => !a.deleted).map((a) => a.name),
      ...quarterGoals.map((g) => g.area),
    ])
  );

  const hasActiveFilters =
    areaFilter !== 'ALL' || statusFilter !== 'ALL' || priorityFilter !== 'ALL' || search.trim() !== '';

  const nextQuarter = getNextQuarter(selectedQuarter);

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Quarter Selector Tabs (matches Screen 3 top tabs) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {QUARTERS.map((q) => {
          const active = q.id === selectedQuarter;
          return (
            <button
              key={q.id}
              type="button"
              onClick={() => onQuarterChange(q.id)}
              className={`min-h-[40px] rounded-full px-4 text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                active
                  ? 'vision-tab-active text-white'
                  : 'border border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              {active ? `${year} · ${q.label} (${q.months})` : q.label}
            </button>
          );
        })}
      </div>

      {/* Momentum Hero Card with Gradient Border (matches Screen 3) */}
      <div className="vision-card-gradient p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <ProgressRing
            percent={momentumPercent}
            size={84}
            strokeWidth={8}
            label={`${momentumPercent}%`}
            variant="cyan-violet"
          />
          <div className="min-w-0">
            <h2 className="font-display text-lg sm:text-xl font-bold text-white truncate">
              {selectedQuarter} Momentum: {momentumPercent}%
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-300 tabular-nums">
              {completedCount} / {quarterGoals.length} {selectedQuarter} Goals Achieved
            </p>
            <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
              {daysLeft} days left in {selectedQuarter} {year}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onAddGoal(areaFilter !== 'ALL' ? areaFilter : undefined)}
          className="hidden sm:inline-flex items-center gap-1.5 rounded-xl vision-btn-primary px-4 py-2.5 text-xs font-semibold whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          Add Goal
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search goals, descriptions, or areas…"
            className="w-full min-h-[42px] rounded-xl border border-slate-800 bg-slate-950/75 pl-10 pr-9 text-sm text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-white"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 sm:flex items-center gap-2">
          <select
            value={areaFilter}
            onChange={(e) => onAreaFilterChange(e.target.value)}
            aria-label="Filter by area"
            className="min-h-[42px] rounded-xl border border-slate-800 bg-slate-950/85 px-2.5 text-xs text-slate-200 focus:border-violet-500 focus:outline-none"
          >
            <option value="ALL">All Areas</option>
            {areaOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as GoalStatus | 'ALL')}
            aria-label="Filter by status"
            className="min-h-[42px] rounded-xl border border-slate-800 bg-slate-950/85 px-2.5 text-xs text-slate-200 focus:border-violet-500 focus:outline-none"
          >
            <option value="ALL">All Status</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as Priority | 'ALL')}
            aria-label="Filter by priority"
            className="min-h-[42px] rounded-xl border border-slate-800 bg-slate-950/85 px-2.5 text-xs text-slate-200 focus:border-violet-500 focus:outline-none"
          >
            <option value="ALL">All Priority</option>
            {PRIORITY_OPTIONS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
      </div>

      {hasActiveFilters && (
        <div className="flex items-center justify-between text-xs text-slate-400 px-1">
          <span>
            Showing {filteredGoals.length} of {quarterGoals.length} goals in {selectedQuarter}
          </span>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              onAreaFilterChange('ALL');
              setStatusFilter('ALL');
              setPriorityFilter('ALL');
            }}
            className="text-sky-400 hover:text-sky-300 font-medium"
          >
            Reset Filters
          </button>
        </div>
      )}

      {/* Grouped Goal Cards */}
      {grouped.length === 0 ? (
        <div className="vision-card p-8 text-center">
          <p className="font-display text-base font-semibold text-white">
            {quarterGoals.length === 0
              ? `No goals planned for ${selectedQuarter} ${year}`
              : 'No goals match your filters'}
          </p>
          <p className="mt-1 text-sm text-slate-400">
            {quarterGoals.length === 0
              ? 'Add a goal here or add rows directly in your connected Google Sheet.'
              : 'Try broadening your search or resetting filters.'}
          </p>
          <button
            type="button"
            onClick={() => onAddGoal(areaFilter !== 'ALL' ? areaFilter : undefined)}
            className="mt-4 inline-flex items-center gap-2 rounded-xl vision-btn-primary px-4 py-2.5 text-sm font-semibold"
          >
            <Plus className="h-4 w-4" />
            Add {selectedQuarter} Goal
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {grouped.map(([areaName, areaGoals]) => {
            const areaObj = areas.find((a) => a.name === areaName && !a.deleted);
            const isAtRiskGroup = areaGoals.every(
              (g) => g.status === 'At Risk' || g.progress < 20
            );
            return (
              <section
                key={areaName}
                className={isAtRiskGroup ? 'vision-card-amber p-4 sm:p-5' : 'vision-card p-4 sm:p-5'}
              >
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        isAtRiskGroup
                          ? 'bg-amber-500/15 text-amber-400'
                          : 'bg-violet-500/15 text-violet-300'
                      }`}
                    >
                      <AreaIcon icon={areaObj?.icon ?? 'target'} className="h-4 w-4" />
                    </div>
                    <h3 className="font-display text-sm sm:text-base font-semibold text-white truncate">
                      {areaName}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onAddGoal(areaName)}
                    className="text-xs font-medium text-sky-400 hover:text-sky-300 whitespace-nowrap shrink-0"
                  >
                    + Add
                  </button>
                </div>

                <div className="divide-y divide-white/5 mt-1">
                  {areaGoals.map((goal) => {
                    const isDone = goal.status === 'Completed' || goal.progress >= 100;
                    const isBehind = !isDone && (goal.status === 'At Risk' || goal.progress < 20);
                    return (
                      <div key={goal.id} className="py-3.5 first:pt-3 last:pb-1">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0 flex-1">
                            <button
                              type="button"
                              onClick={() => onToggleComplete(goal)}
                              aria-label={
                                isDone ? `Mark ${goal.title} incomplete` : `Complete ${goal.title}`
                              }
                              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
                                isDone
                                  ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                                  : isBehind
                                    ? 'border-amber-400/70 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20'
                                    : 'border-slate-600 hover:border-sky-400'
                              }`}
                            >
                              {isDone ? (
                                <Check className="h-3.5 w-3.5 stroke-[3]" />
                              ) : isBehind ? (
                                <AlertTriangle className="h-3 w-3" />
                              ) : null}
                            </button>

                            <div
                              className="min-w-0 flex-1 cursor-pointer"
                              onClick={() => onEditGoal(goal)}
                            >
                              <p
                                className={`text-sm font-medium leading-snug ${
                                  isDone ? 'text-slate-300 line-through decoration-slate-600' : 'text-white'
                                }`}
                              >
                                {goal.title}
                              </p>
                              <p className="mt-0.5 text-xs text-slate-400">
                                {goal.status}
                                {goal.tasksTotal > 0 && ` · ${goal.tasksDone}/${goal.tasksTotal} tasks done`}
                                {goal.targetDate && ` · Due ${goal.targetDate}`}
                                {goal.priority === 'HIGH' && ' · HIGH'}
                              </p>
                              {goal.description && (
                                <p className="mt-1 text-xs text-slate-400/85 line-clamp-2">
                                  {goal.description}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={`font-mono text-xs font-semibold tabular-nums ${
                                isDone
                                  ? 'text-emerald-400'
                                  : isBehind
                                    ? 'text-amber-300'
                                    : 'text-sky-300'
                              }`}
                            >
                              {goal.progress}%
                            </span>
                            <button
                              type="button"
                              onClick={() => onEditGoal(goal)}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800/80 hover:text-white"
                              aria-label={`Edit ${goal.title}`}
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteGoal(goal)}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-red-500/15 hover:text-red-300"
                              aria-label={`Delete ${goal.title}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        {isBehind && (
                          <div className="mt-2.5 pl-9 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onCarryForward(goal, nextQuarter)}
                              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-amber-500/45 bg-amber-500/12 px-3.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/22 transition-colors"
                            >
                              <span>
                                Carry forward to {nextQuarter}
                              </span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
