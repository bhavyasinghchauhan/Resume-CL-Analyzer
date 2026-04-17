'use client';

import type { ProgressStep } from '@/types';

interface ProgressStepperProps {
  step: ProgressStep;
  steps?: ProgressStep[];
}

const LABELS: Partial<Record<ProgressStep, string>> = {
  parsing: 'Parsing resume',
  analyzing: 'Analyzing',
  rewriting: 'Rewriting',
  comparing: 'Comparing',
  'cover-letter': 'Cover letter'
};

const DEFAULT_STEPS: ProgressStep[] = [
  'parsing',
  'analyzing',
  'rewriting',
  'comparing',
  'cover-letter'
];

export default function ProgressStepper({ step, steps }: ProgressStepperProps) {
  const ordered = steps && steps.length > 0 ? steps : DEFAULT_STEPS;
  const lookup: ProgressStep[] = [...ordered, 'done'];
  const currentIdx = lookup.indexOf(step);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <ol className="flex flex-wrap items-center gap-3">
        {ordered.map((key, i) => {
          const done = currentIdx > i;
          const active = currentIdx === i;
          return (
            <li key={key} className="flex items-center gap-3">
              <span
                className={[
                  'flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition',
                  done
                    ? 'bg-emerald-500 text-white'
                    : active
                    ? 'bg-brand-500 text-white animate-pulse-slow'
                    : 'bg-slate-200 text-slate-600'
                ].join(' ')}
                aria-current={active ? 'step' : undefined}
              >
                {done ? '✓' : i + 1}
              </span>
              <span
                className={[
                  'text-sm font-medium',
                  done ? 'text-emerald-600' : active ? 'text-brand-700' : 'text-slate-500'
                ].join(' ')}
              >
                {LABELS[key] || key}
              </span>
              {i < ordered.length - 1 && (
                <span className="hidden h-px w-8 bg-slate-200 md:block" />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
