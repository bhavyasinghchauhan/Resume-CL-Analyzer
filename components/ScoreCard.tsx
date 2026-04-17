'use client';

import type { AnalysisBreakdown } from '@/types';

interface ScoreCardProps {
  score: number;
  breakdown: AnalysisBreakdown;
}

const CATEGORIES: { key: keyof AnalysisBreakdown; label: string; max: number; color: string }[] = [
  { key: 'grammar', label: 'Grammar', max: 20, color: 'bg-sky-500' },
  { key: 'keywords', label: 'Keywords', max: 30, color: 'bg-brand-500' },
  { key: 'skills', label: 'Skills', max: 25, color: 'bg-emerald-500' },
  { key: 'experience', label: 'Experience', max: 15, color: 'bg-amber-500' },
  { key: 'format', label: 'Format', max: 10, color: 'bg-violet-500' }
];

function scoreColor(score: number): { ring: string; text: string; label: string } {
  if (score >= 80) return { ring: 'stroke-emerald-500', text: 'text-emerald-600', label: 'Excellent' };
  if (score >= 60) return { ring: 'stroke-amber-500', text: 'text-amber-600', label: 'Good' };
  if (score >= 40) return { ring: 'stroke-orange-500', text: 'text-orange-600', label: 'Needs Work' };
  return { ring: 'stroke-red-500', text: 'text-red-600', label: 'Poor' };
}

export default function ScoreCard({ score, breakdown }: ScoreCardProps) {
  const safeScore = Math.max(0, Math.min(100, Math.round(score)));
  const { ring, text, label } = scoreColor(safeScore);
  const circumference = 2 * Math.PI * 54;
  const offset = circumference - (safeScore / 100) * circumference;

  return (
    <div className="grid gap-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:grid-cols-[auto_1fr] md:gap-10">
      <div className="flex flex-col items-center justify-center">
        <div className="relative h-36 w-36">
          <svg className="h-full w-full -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
            <circle cx="60" cy="60" r="54" strokeWidth="10" className="fill-none stroke-slate-200" />
            <circle
              cx="60"
              cy="60"
              r="54"
              strokeWidth="10"
              strokeLinecap="round"
              className={`fill-none ${ring} transition-all duration-700`}
              style={{ strokeDasharray: circumference, strokeDashoffset: offset }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={`text-4xl font-bold ${text}`}>{safeScore}</span>
            <span className="text-xs font-medium text-slate-500">/ 100</span>
          </div>
        </div>
        <p className={`mt-3 text-sm font-semibold ${text}`}>{label}</p>
      </div>

      <div className="flex flex-col justify-center gap-3">
        <h3 className="text-lg font-semibold text-slate-800">Breakdown</h3>
        {CATEGORIES.map((cat) => {
          const value = Math.max(0, Math.min(cat.max, breakdown[cat.key] ?? 0));
          const pct = (value / cat.max) * 100;
          return (
            <div key={cat.key}>
              <div className="mb-1 flex items-center justify-between text-sm">
                <span className="font-medium text-slate-700">{cat.label}</span>
                <span className="tabular-nums text-slate-500">
                  {value} / {cat.max}
                </span>
              </div>
              <div
                className="h-2.5 overflow-hidden rounded-full bg-slate-100"
                role="progressbar"
                aria-valuenow={value}
                aria-valuemin={0}
                aria-valuemax={cat.max}
                aria-label={`${cat.label} score`}
              >
                <div
                  className={`h-full rounded-full ${cat.color} transition-all duration-700`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
