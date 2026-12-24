import {
  AlertTriangle,
  ArrowRight,
  Check,
  Edit3,
  FileSpreadsheet,
  Plus,
  Target,
} from 'lucide-react';
import { useState } from 'react';
import {
  QUARTERS,
  type FocusAreaRecord,
  type GoalRecord,
  type Quarter,
} from '../types';
import { AreaIcon } from './AreaIcon';
import { ProgressRing } from './ProgressRing';

interface DashboardViewProps {
  year: number;
  activeQuarter: Quarter;
  goals: GoalRecord[];
  areas: FocusAreaRecord[];
  quarterlyTarget: string;
  onSaveQuarterlyTarget: (target: string) => void;
  onSelectArea: (areaName: string) => void;
  onAddGoal: (defaultArea?: string) => void;
  onOpenQuarters: (quarter: Quarter) => void;
  onImportRoadmap?: () => void;
}

export function DashboardView({
  year,
  activeQuarter,
  goals,
  areas,
  quarterlyTarget,
  onSaveQuarterlyTarget,
  onSelectArea,
  onAddGoal,
  onOpenQuarters,
  onImportRoadmap,
}: DashboardViewProps) {
  const [editingTarget, setEditingTarget] = useState(false);
  const [targetDraft, setTargetDraft] = useState(quarterlyTarget);

  const yearGoals = goals.filter((g) => g.year === year && !g.deleted);
  const totalCount = yearGoals.length;
  const doneCount = yearGoals.filter((g) => g.status === 'Completed' || g.progress >= 100).length;
  const activeCount = yearGoals.filter(
    (g) => (g.status === 'Active' || g.status === 'In Progress' || g.status === 'At Risk') && g.progress < 100
  ).length;
  const pendingCount = yearGoals.filter((g) => g.status === 'Not Started' && g.progress === 0).length;
  const yearProgress =
    totalCount > 0
      ? Number((yearGoals.reduce((sum, g) => sum + g.progress, 0) / totalCount).toFixed(1))
      : 0;

  const quarterGoals = yearGoals.filter((g) => g.quarter === activeQuarter);
  const quarterProgress =
    quarterGoals.length > 0
      ? Math.round(quarterGoals.reduce((sum, g) => sum + g.progress, 0) / quarterGoals.length)
      : 0;
  const quarterMeta = QUARTERS.find((q) => q.id === activeQuarter) ?? QUARTERS[0];

  // Derive area stats from real goals
  const areaNames = Array.from(
    new Set([
      ...areas.filter((a) => !a.deleted).map((a) => a.name),
      ...yearGoals.map((g) => g.area),
    ])
  );

  const areaStats = areaNames.map((name) => {
    const areaObj = areas.find((a) => a.name === name && !a.deleted);
    const matchingGoals = yearGoals.filter((g) => g.area === name);
    const avgProgress =
      matchingGoals.length > 0
        ? Math.round(matchingGoals.reduce((sum, g) => sum + g.progress, 0) / matchingGoals.length)
        : 0;
    const tasksTotal = matchingGoals.reduce(
      (sum, g) => sum + (g.tasksTotal > 0 ? g.tasksTotal : 1),
      0
    );
    const hasAtRisk = matchingGoals.some((g) => g.status === 'At Risk');
    const isBehind =
      hasAtRisk || (matchingGoals.length > 0 && avgProgress < 25);

    return {
      name,
      areaObj,
      goalCount: matchingGoals.length,
      tasksCount: tasksTotal,
      avgProgress,
      isBehind,
      priority: areaObj?.priority ?? (matchingGoals.some((g) => g.priority === 'HIGH') ? 'HIGH' : 'MEDIUM'),
      icon: areaObj?.icon ?? 'target',
    };
  });

  const behindAreas = areaStats.filter((a) => a.isBehind);
  const todayFocusGoal = yearGoals.find((g) => g.isTodayFocus);

  const handleSaveTarget = () => {
    onSaveQuarterlyTarget(targetDraft.trim());
    setEditingTarget(false);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {onImportRoadmap && totalCount < 10 && (
        <section className="vision-card-gradient p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-400">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-sm sm:text-base font-bold text-white">
                Ready to import your 66 goals into Google Sheets
              </h3>
              <p className="mt-0.5 text-xs text-slate-300 leading-relaxed">
                Push all 7 focus areas and every Yearly, Q1, and Q2 goal you shared directly into your connected spreadsheet (duplicates are skipped automatically).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onImportRoadmap}
            className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl vision-btn-primary px-4 text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            Import 66 Goals
          </button>
        </section>
      )}

      {/* Hero Year Progress Card (matches Screen 2 top card) */}
      <section className="vision-card p-5 sm:p-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-400">{year} Year Progress</p>
            <p className="mt-1 font-display text-4xl sm:text-5xl font-bold tracking-tight text-white tabular-nums">
              {yearProgress.toFixed(1)}%
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs font-semibold tracking-wider text-slate-400">
              COMPLETE
            </p>
            {totalCount === 0 && (
              <button
                type="button"
                onClick={() => onAddGoal()}
                className="mt-2 inline-flex items-center gap-1.5 rounded-xl vision-btn-primary px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Add First Goal
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-slate-800/90">
          <div
            className="h-full rounded-full vision-progress-gradient transition-all duration-500"
            style={{ width: `${Math.min(100, yearProgress)}%` }}
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-300 tabular-nums">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-violet-400" />
            {totalCount} Goals Total
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            {doneCount} Done
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-sky-400" />
            {activeCount} Active
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-slate-500" />
            {pendingCount} Pending
          </span>
        </div>
      </section>

      {/* 2-Column Track & At Risk / Neglected (matches Screen 2 middle split) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4">
        <button
          type="button"
          onClick={() => onOpenQuarters(activeQuarter)}
          className="vision-card lg:col-span-5 p-5 text-left hover:border-violet-500/45 transition-colors flex flex-col items-center justify-center"
        >
          <div className="w-full flex items-center justify-between mb-3">
            <span className="font-display text-sm font-semibold text-white">
              {activeQuarter} Goal Track
            </span>
            <ArrowRight className="h-4 w-4 text-slate-500" />
          </div>
          <ProgressRing
            percent={quarterProgress}
            size={128}
            strokeWidth={11}
            label={`${quarterProgress}%`}
            sublabel={quarterMeta.months}
            variant="cyan-violet"
          />
          <p className="mt-3 text-xs text-slate-400 tabular-nums">
            {quarterGoals.filter((g) => g.status === 'Completed' || g.progress >= 100).length}{' '}
            / {quarterGoals.length} goals achieved in {activeQuarter}
          </p>
        </button>

        {/* Warm bronze At Risk / Neglected card */}
        <div className="vision-card-amber lg:col-span-7 p-5 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>At Risk / Neglected</span>
            </div>

            {behindAreas.length > 0 ? (
              <>
                <h3 className="mt-3 font-display text-lg font-bold text-amber-300 tabular-nums">
                  {behindAreas.length} Focus {behindAreas.length === 1 ? 'Area' : 'Areas'} Behind
                </h3>
                <ul className="mt-2.5 space-y-1.5">
                  {behindAreas.slice(0, 4).map((area) => (
                    <li key={area.name}>
                      <button
                        type="button"
                        onClick={() => onSelectArea(area.name)}
                        className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-sm text-amber-100 hover:bg-amber-500/10 transition-colors"
                      >
                        <span>· {area.name}</span>
                        <span className="font-mono text-xs text-amber-300 tabular-nums">
                          {area.avgProgress}%
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <>
                <h3 className="mt-3 font-display text-lg font-bold text-white">
                  {totalCount === 0 ? 'No Goals Tracked Yet' : 'All Focus Areas On Track'}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-amber-100/75">
                  {totalCount === 0
                    ? 'Add goals to any focus area and we will highlight anything slipping below 25% progress or marked At Risk.'
                    : 'Every active focus area is progressing steadily. Keep checking in weekly and syncing with Google Sheets.'}
                </p>
              </>
            )}
          </div>

          {todayFocusGoal && (
            <div className="mt-4 pt-3 border-t border-amber-500/20 flex items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-1.5 text-amber-200 min-w-0">
                <Target className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                <span className="truncate">Today's Focus: {todayFocusGoal.title}</span>
              </span>
              <span className="font-mono text-amber-300 tabular-nums shrink-0">
                {todayFocusGoal.progress}%
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Focus Areas Grid (matches Screen 2 2x2 grid, expands to 4 cols on desktop) */}
      <section>
        <div className="flex items-center justify-between gap-3 mb-3">
          <h2 className="font-display text-base font-semibold text-white">
            Focus Areas
          </h2>
          <button
            type="button"
            onClick={() => onAddGoal()}
            className="text-xs font-semibold text-sky-400 hover:text-sky-300"
          >
            + Add Goal
          </button>
        </div>

        {areaStats.length === 0 ? (
          <div className="vision-card p-8 text-center">
            <p className="font-display text-base font-semibold text-white">
              Your workspace is clean and ready
            </p>
            <p className="mt-1 text-sm text-slate-400">
              Create your first goal or focus area—it will sync straight into Google Sheets.
            </p>
            <button
              type="button"
              onClick={() => onAddGoal()}
              className="mt-4 inline-flex items-center gap-2 rounded-xl vision-btn-primary px-4 py-2.5 text-sm font-semibold"
            >
              <Plus className="h-4 w-4" />
              Create First Goal
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {areaStats.map((item) => (
              <button
                key={item.name}
                type="button"
                onClick={() => onSelectArea(item.name)}
                className={`p-4 text-left transition-all hover:scale-[1.01] ${
                  item.isBehind ? 'vision-card-amber' : 'vision-card hover:border-violet-500/45'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                      item.isBehind
                        ? 'bg-amber-500/15 text-amber-400'
                        : 'bg-violet-500/15 text-violet-300'
                    }`}
                  >
                    <AreaIcon icon={item.icon} className="h-4 w-4" />
                  </div>
                  {item.priority === 'HIGH' && (
                    <span className="text-[11px] font-bold tracking-wider text-red-400">
                      HIGH
                    </span>
                  )}
                </div>

                <h3 className="mt-3 font-display text-sm font-semibold text-white truncate">
                  {item.name}
                </h3>

                <div className="mt-2.5 flex items-center gap-2.5">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800/90">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        item.isBehind ? 'bg-amber-500' : 'vision-progress-gradient'
                      }`}
                      style={{ width: `${item.avgProgress}%` }}
                    />
                  </div>
                  <span className="font-mono text-xs font-semibold text-slate-200 tabular-nums shrink-0">
                    {item.avgProgress}%
                  </span>
                </div>

                <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400">
                  <span className="tabular-nums">
                    {item.goalCount === 0
                      ? '0 goals yet'
                      : `${item.goalCount} ${item.goalCount === 1 ? 'goal' : 'goals'} · ${item.tasksCount} tasks`}
                  </span>
                  {item.isBehind && (
                    <span className="flex items-center gap-1 font-medium text-amber-300">
                      <AlertTriangle className="h-3 w-3" />
                      Attention
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Quarterly Target Card (matches Screen 2 bottom card, editable & synced to Sheet Config) */}
      <section className="vision-card p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Target className="h-5 w-5 text-violet-400 shrink-0" />
            <div>
              <h3 className="font-display text-sm font-semibold text-white">
                {activeQuarter} Quarterly Target
              </h3>
              {!editingTarget && (
                <p className="mt-0.5 text-sm text-slate-300">
                  {quarterlyTarget || `Set your primary ${activeQuarter} ${year} objective`}
                </p>
              )}
            </div>
          </div>

          {!editingTarget ? (
            <button
              type="button"
              onClick={() => {
                setTargetDraft(quarterlyTarget);
                setEditingTarget(true);
              }}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-700/70 bg-slate-900/70 text-slate-300 hover:bg-slate-800 hover:text-white"
              aria-label="Edit quarterly target"
            >
              <Edit3 className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSaveTarget}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg vision-btn-primary px-3 text-xs font-semibold shrink-0"
            >
              <Check className="h-3.5 w-3.5" />
              Save
            </button>
          )}
        </div>

        {editingTarget && (
          <input
            type="text"
            autoFocus
            value={targetDraft}
            onChange={(e) => setTargetDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSaveTarget();
              if (e.key === 'Escape') setEditingTarget(false);
            }}
            placeholder={`e.g. ${activeQuarter} Preparation & Key Milestones`}
            className="mt-3 w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none"
          />
        )}
      </section>
    </div>
  );
}
