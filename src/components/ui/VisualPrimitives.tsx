import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Info } from 'lucide-react';

interface CircularProgressRingProps {
  value: number;
  max?: number;
  size?: number;
  strokeWidth?: number;
  label: string;
  sublabel?: string;
  tone?: 'royal' | 'emerald' | 'amber';
}

export const CircularProgressRing: React.FC<CircularProgressRingProps> = ({
  value,
  max = 100,
  size = 104,
  strokeWidth = 9,
  label,
  sublabel,
  tone = 'royal',
}) => {
  const clamped = Math.max(0, Math.min(max, value));
  const pct = max > 0 ? Math.round((clamped / max) * 100) : 0;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  const strokeClass =
    tone === 'emerald'
      ? 'stroke-emerald-500'
      : tone === 'amber'
        ? 'stroke-amber-500'
        : 'stroke-blue-600 dark:stroke-blue-500';

  return (
    <div className="flex items-center gap-4">
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={clamped}
        className="relative shrink-0 flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            className="stroke-slate-200 dark:stroke-slate-800"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className={`${strokeClass} transition-[stroke-dashoffset] duration-300`}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white">
            {pct}%
          </span>
        </div>
      </div>
      <div className="min-w-0">
        <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
          {label}
        </div>
        {sublabel && (
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
            {sublabel}
          </div>
        )}
      </div>
    </div>
  );
};

interface SkillProgressBarProps {
  label: string;
  value: number;
  max: number;
  meta?: string;
  tone?: 'royal' | 'emerald' | 'amber' | 'slate';
}

export const SkillProgressBar: React.FC<SkillProgressBarProps> = ({
  label,
  value,
  max,
  meta,
  tone = 'royal',
}) => {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  const barColor =
    tone === 'emerald'
      ? 'bg-emerald-600'
      : tone === 'amber'
        ? 'bg-amber-500'
        : tone === 'slate'
          ? 'bg-slate-400 dark:bg-slate-600'
          : 'bg-blue-600';

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
          {label}
        </span>
        <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
          {meta ?? `${value}/${max}`}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"
      >
        <div
          className={`h-full rounded-full ${barColor} transition-all duration-200`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};

interface InfoTooltipProps {
  label: string;
  text: string;
}

export const InfoTooltip: React.FC<InfoTooltipProps> = ({ label, text }) => {
  const [open, setOpen] = useState(false);

  return (
    <span className="relative inline-flex items-center">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        aria-label={label}
        className="p-1 rounded-full text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 focus-visible:outline-2 focus-visible:outline-blue-600"
      >
        <Info className="w-3.5 h-3.5" />
      </button>
      {open && (
        <span
          role="tooltip"
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-60 p-2.5 rounded-lg bg-[#0B1528] text-slate-100 text-[11px] leading-relaxed shadow-lg border border-slate-700 z-40 pointer-events-none"
        >
          {text}
        </span>
      )}
    </span>
  );
};

interface ExpandablePanelProps {
  title: string;
  summary?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

export const ExpandablePanel: React.FC<ExpandablePanelProps> = ({
  title,
  summary,
  defaultOpen = false,
  children,
}) => {
  const [expanded, setExpanded] = useState(defaultOpen);

  return (
    <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between gap-3 text-left text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white py-1 focus-visible:outline-2 focus-visible:outline-blue-600 rounded"
      >
        <span className="truncate">
          {title}
          {summary ? (
            <span className="text-slate-400 font-normal"> · {summary}</span>
          ) : null}
        </span>
        {expanded ? (
          <ChevronUp className="w-4 h-4 shrink-0 text-slate-400" />
        ) : (
          <ChevronDown className="w-4 h-4 shrink-0 text-slate-400" />
        )}
      </button>
      {expanded && <div className="pt-3">{children}</div>}
    </div>
  );
};
