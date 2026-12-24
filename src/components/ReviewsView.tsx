import { Save, Star, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  QUARTERS,
  type GoalRecord,
  type Quarter,
  type QuarterReviewRecord,
} from '../types';

interface ReviewsViewProps {
  year: number;
  selectedQuarter: Quarter;
  goals: GoalRecord[];
  reviews: QuarterReviewRecord[];
  onQuarterChange: (quarter: Quarter) => void;
  onSaveReview: (
    data: Omit<QuarterReviewRecord, 'id' | 'updatedAt' | 'deleted'>,
    existingId?: string
  ) => void;
  onDeleteReview: (review: QuarterReviewRecord) => void;
}

export function ReviewsView({
  year,
  selectedQuarter,
  goals,
  reviews,
  onQuarterChange,
  onSaveReview,
  onDeleteReview,
}: ReviewsViewProps) {
  const yearGoals = goals.filter((g) => !g.deleted && g.year === year);
  const existingReview = reviews.find(
    (r) => !r.deleted && r.year === year && r.quarter === selectedQuarter
  );

  const [wins, setWins] = useState('');
  const [challenges, setChallenges] = useState('');
  const [lessons, setLessons] = useState('');
  const [nextFocus, setNextFocus] = useState('');
  const [rating, setRating] = useState(4);

  useEffect(() => {
    if (existingReview) {
      setWins(existingReview.wins);
      setChallenges(existingReview.challenges);
      setLessons(existingReview.lessons);
      setNextFocus(existingReview.nextFocus);
      setRating(existingReview.rating);
    } else {
      setWins('');
      setChallenges('');
      setLessons('');
      setNextFocus('');
      setRating(4);
    }
  }, [existingReview, year, selectedQuarter]);

  // Real quarterly progress chart metrics
  const quarterStats = QUARTERS.map((q) => {
    const qGoals = yearGoals.filter((g) => g.quarter === q.id);
    const avg =
      qGoals.length > 0
        ? Math.round(qGoals.reduce((sum, g) => sum + g.progress, 0) / qGoals.length)
        : 0;
    const done = qGoals.filter((g) => g.status === 'Completed' || g.progress >= 100).length;
    return { ...q, avg, total: qGoals.length, done };
  });

  // Real area performance bars
  const areaNames = Array.from(new Set(yearGoals.map((g) => g.area)));
  const areaStats = areaNames
    .map((name) => {
      const aGoals = yearGoals.filter((g) => g.area === name);
      const avg = Math.round(
        aGoals.reduce((sum, g) => sum + g.progress, 0) / aGoals.length
      );
      return { name, avg, count: aGoals.length };
    })
    .sort((a, b) => b.avg - a.avg);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveReview(
      {
        year,
        quarter: selectedQuarter,
        wins: wins.trim(),
        challenges: challenges.trim(),
        lessons: lessons.trim(),
        nextFocus: nextFocus.trim(),
        rating,
      },
      existingReview?.id
    );
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <div>
        <h2 className="font-display text-xl font-bold text-white">
          Reviews & Progress Analytics
        </h2>
        <p className="text-xs text-slate-400">
          Real {year} performance metrics and quarterly reflections synced with Google Sheets.
        </p>
      </div>

      {/* Real SVG Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Quarterly Completion Chart */}
        <div className="vision-card p-5">
          <h3 className="font-display text-sm font-semibold text-white mb-4">
            {year} Quarterly Momentum
          </h3>
          <div className="grid grid-cols-4 gap-3 items-end h-40 pt-4">
            {quarterStats.map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() => onQuarterChange(q.id)}
                className="flex flex-col items-center h-full justify-end group"
              >
                <span className="font-mono text-xs font-semibold text-slate-200 tabular-nums mb-1.5">
                  {q.avg}%
                </span>
                <div className="w-full max-w-[52px] flex-1 rounded-t-xl bg-slate-800/60 flex items-end overflow-hidden">
                  <div
                    className={`w-full rounded-t-xl transition-all duration-500 ${
                      q.id === selectedQuarter
                        ? 'vision-progress-gradient'
                        : 'bg-slate-600/75 group-hover:bg-violet-500/70'
                    }`}
                    style={{ height: `${Math.max(q.avg, q.total > 0 ? 6 : 0)}%` }}
                  />
                </div>
                <span
                  className={`mt-2 text-xs font-semibold ${
                    q.id === selectedQuarter ? 'text-sky-300' : 'text-slate-400'
                  }`}
                >
                  {q.id}
                </span>
                <span className="text-[10px] text-slate-500 tabular-nums">
                  {q.done}/{q.total}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Area Breakdown Chart */}
        <div className="vision-card p-5">
          <h3 className="font-display text-sm font-semibold text-white mb-4">
            Progress by Focus Area
          </h3>
          {areaStats.length === 0 ? (
            <div className="h-40 flex items-center justify-center text-xs text-slate-400">
              Add goals to see focus area analytics.
            </div>
          ) : (
            <div className="space-y-3 max-h-44 overflow-y-auto pr-1">
              {areaStats.map((a) => (
                <div key={a.name}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-slate-200 truncate pr-2">{a.name}</span>
                    <span className="font-mono text-slate-300 tabular-nums shrink-0">
                      {a.avg}% · {a.count} {a.count === 1 ? 'goal' : 'goals'}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800/80">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        a.avg < 25 ? 'bg-amber-500' : 'vision-progress-gradient'
                      }`}
                      style={{ width: `${a.avg}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quarter Review Editor */}
      <form onSubmit={handleSubmit} className="vision-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/5">
          <div>
            <h3 className="font-display text-base font-bold text-white">
              {year} · {selectedQuarter} Reflection
            </h3>
            <p className="text-xs text-slate-400">
              {existingReview
                ? `Last saved ${new Date(existingReview.updatedAt).toLocaleString()}`
                : 'No reflection logged yet for this quarter.'}
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            {QUARTERS.map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() => onQuarterChange(q.id)}
                className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold transition-colors ${
                  q.id === selectedQuarter
                    ? 'vision-tab-active text-white'
                    : 'border border-slate-800 bg-slate-900/60 text-slate-400 hover:text-white'
                }`}
              >
                {q.id}
              </button>
            ))}
          </div>
        </div>

        {/* Quarter Rating */}
        <div>
          <span className="text-xs font-medium text-slate-300 block mb-2">
            Overall Quarter Rating
          </span>
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRating(n)}
                className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${
                  n <= rating
                    ? 'border-amber-500/45 bg-amber-500/15 text-amber-300'
                    : 'border-slate-800 bg-slate-950/60 text-slate-600 hover:text-slate-400'
                }`}
                aria-label={`Rate ${n} out of 5`}
              >
                <Star className={`h-4 w-4 ${n <= rating ? 'fill-amber-400' : ''}`} />
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block">
            <span className="text-xs font-medium text-emerald-300">Key Wins</span>
            <textarea
              rows={3}
              value={wins}
              onChange={(e) => setWins(e.target.value)}
              placeholder="What goals or milestones did you nail this quarter?"
              className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none resize-none"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-amber-300">Challenges & Blockers</span>
            <textarea
              rows={3}
              value={challenges}
              onChange={(e) => setChallenges(e.target.value)}
              placeholder="What slowed momentum or stayed unfinished?"
              className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none resize-none"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-sky-300">Lessons Learned</span>
            <textarea
              rows={3}
              value={lessons}
              onChange={(e) => setLessons(e.target.value)}
              placeholder="Insights or habits worth keeping going forward…"
              className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none resize-none"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-violet-300">Next Quarter Focus</span>
            <textarea
              rows={3}
              value={nextFocus}
              onChange={(e) => setNextFocus(e.target.value)}
              placeholder="Top 1–3 priorities carrying into the next quarter…"
              className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none resize-none"
            />
          </label>
        </div>

        <div className="flex items-center justify-between gap-3 pt-2">
          {existingReview ? (
            <button
              type="button"
              onClick={() => onDeleteReview(existingReview)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 text-xs font-semibold text-red-300 hover:bg-red-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Review
            </button>
          ) : (
            <span />
          )}

          <button
            type="submit"
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl vision-btn-primary px-5 text-sm font-semibold"
          >
            <Save className="h-4 w-4" />
            Save Review to Sheet
          </button>
        </div>
      </form>
    </div>
  );
}
