import { AlertTriangle, Edit3, Plus, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { FocusAreaRecord, GoalRecord, Priority } from '../types';
import { AreaIcon } from './AreaIcon';
import { ProgressRing } from './ProgressRing';

interface AreasViewProps {
  year: number;
  areas: FocusAreaRecord[];
  goals: GoalRecord[];
  onAddArea: () => void;
  onEditArea: (area: FocusAreaRecord) => void;
  onDeleteArea: (area: FocusAreaRecord) => void;
  onAddGoalInArea: (areaName: string) => void;
  onViewAreaGoals: (areaName: string) => void;
}

export function AreasView({
  year,
  areas,
  goals,
  onAddArea,
  onEditArea,
  onDeleteArea,
  onAddGoalInArea,
  onViewAreaGoals,
}: AreasViewProps) {
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<Priority | 'ALL'>('ALL');

  const activeAreas = useMemo(
    () => areas.filter((a) => !a.deleted),
    [areas]
  );

  const yearGoals = useMemo(
    () => goals.filter((g) => !g.deleted && g.year === year),
    [goals, year]
  );

  const filteredAreas = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeAreas.filter((a) => {
      if (priorityFilter !== 'ALL' && a.priority !== priorityFilter) return false;
      if (
        q &&
        !a.name.toLowerCase().includes(q) &&
        !a.targetSummary.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [activeAreas, search, priorityFilter]);

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-white">Focus Areas</h2>
          <p className="text-xs text-slate-400">
            Organize your {year} goals into meaningful pillars synced with your Google Sheet.
          </p>
        </div>
        <button
          type="button"
          onClick={onAddArea}
          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl vision-btn-primary px-4 text-xs font-semibold whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          New Focus Area
        </button>
      </div>

      {/* Search + priority filter */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search focus areas…"
            className="w-full min-h-[42px] rounded-xl border border-slate-800 bg-slate-950/75 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950/75 p-1">
          {(['ALL', 'HIGH', 'MEDIUM', 'LOW'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPriorityFilter(p)}
              className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                priorityFilter === p
                  ? 'bg-violet-500/20 text-violet-200 border border-violet-500/40'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {p === 'ALL' ? 'All' : p}
            </button>
          ))}
        </div>
      </div>

      {filteredAreas.length === 0 ? (
        <div className="vision-card p-8 text-center">
          <p className="font-display text-base font-semibold text-white">
            {activeAreas.length === 0 ? 'No focus areas yet' : 'No matching focus areas'}
          </p>
          <p className="mt-1 text-sm text-slate-400">
            {activeAreas.length === 0
              ? 'Create areas like Career Growth, Health & Fitness, or AI & Learning.'
              : 'Adjust your search or priority filter.'}
          </p>
          {activeAreas.length === 0 && (
            <button
              type="button"
              onClick={onAddArea}
              className="mt-4 inline-flex items-center gap-2 rounded-xl vision-btn-primary px-4 py-2.5 text-sm font-semibold"
            >
              <Plus className="h-4 w-4" />
              Create Focus Area
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredAreas.map((area) => {
            const areaGoals = yearGoals.filter((g) => g.area === area.name);
            const completed = areaGoals.filter(
              (g) => g.status === 'Completed' || g.progress >= 100
            ).length;
            const avgProgress =
              areaGoals.length > 0
                ? Math.round(
                    areaGoals.reduce((sum, g) => sum + g.progress, 0) / areaGoals.length
                  )
                : 0;
            const isBehind =
              areaGoals.some((g) => g.status === 'At Risk') ||
              (areaGoals.length > 0 && avgProgress < 25);

            return (
              <div
                key={area.id}
                className={isBehind ? 'vision-card-amber p-5 flex flex-col' : 'vision-card p-5 flex flex-col'}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
                      style={{
                        backgroundColor: `${area.color}1a`,
                        borderColor: `${area.color}4d`,
                        color: area.color,
                      }}
                    >
                      <AreaIcon icon={area.icon} className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-base font-bold text-white truncate">
                        {area.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {area.priority} Priority
                        {isBehind ? ' · Behind Schedule' : ''}
                      </p>
                    </div>
                  </div>
                  <ProgressRing
                    percent={avgProgress}
                    size={56}
                    strokeWidth={6}
                    label={`${avgProgress}%`}
                    variant={isBehind ? 'amber' : 'cyan-violet'}
                  />
                </div>

                {area.targetSummary && (
                  <p className="mt-3 text-xs leading-relaxed text-slate-300">
                    {area.targetSummary}
                  </p>
                )}

                <div className="mt-4 flex items-center justify-between text-xs text-slate-400 tabular-nums">
                  <span>
                    {completed} / {areaGoals.length} goals completed in {year}
                  </span>
                  {isBehind && (
                    <span className="inline-flex items-center gap-1 font-medium text-amber-300">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Attention
                    </span>
                  )}
                </div>

                <div className="mt-4 pt-3.5 border-t border-white/5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onViewAreaGoals(area.name)}
                      className="min-h-[36px] rounded-lg border border-slate-700/80 bg-slate-900/70 px-3 text-xs font-medium text-slate-200 hover:bg-slate-800"
                    >
                      View Goals
                    </button>
                    <button
                      type="button"
                      onClick={() => onAddGoalInArea(area.name)}
                      className="min-h-[36px] rounded-lg border border-violet-500/40 bg-violet-500/12 px-3 text-xs font-semibold text-violet-200 hover:bg-violet-500/20"
                    >
                      + Goal
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEditArea(area)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
                      aria-label={`Edit ${area.name}`}
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteArea(area)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-red-500/15 hover:text-red-300"
                      aria-label={`Delete ${area.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
