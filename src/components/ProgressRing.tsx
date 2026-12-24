import { useId } from 'react';

interface ProgressRingProps {
  percent: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
  variant?: 'cyan-violet' | 'violet' | 'emerald' | 'amber';
}

export function ProgressRing({
  percent,
  size = 112,
  strokeWidth = 9,
  label,
  sublabel,
  variant = 'cyan-violet',
}: ProgressRingProps) {
  const gradId = useId().replace(/:/g, '');
  const clamped = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  const stops =
    variant === 'emerald'
      ? ['#34d399', '#22c55e']
      : variant === 'amber'
        ? ['#fbbf24', '#d97706']
        : variant === 'violet'
          ? ['#38bdf8', '#a855f7']
          : ['#8b5cf6', '#38bdf8'];

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <defs>
          <linearGradient id={`ring-${gradId}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={stops[0]} />
            <stop offset="100%" stopColor={stops[1]} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(51, 65, 95, 0.45)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#ring-${gradId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{
            transition: 'stroke-dashoffset 450ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        />
      </svg>
      {(label !== undefined || sublabel !== undefined) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
          {label !== undefined && (
            <span className="font-display text-xl font-bold leading-none text-white tabular-nums">
              {label}
            </span>
          )}
          {sublabel !== undefined && (
            <span className="mt-1 text-[11px] font-medium text-slate-400 leading-tight">
              {sublabel}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
