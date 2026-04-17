'use client';

import type { HighlightChangeType, HighlightedChange } from '@/types';

interface HighlightedChangesListProps {
  changes: HighlightedChange[];
}

const TYPE_STYLES: Record<HighlightChangeType, { bg: string; text: string; label: string }> = {
  added: { bg: 'bg-emerald-100', text: 'text-emerald-800', label: 'ADDED' },
  modified: { bg: 'bg-blue-100', text: 'text-blue-800', label: 'MODIFIED' },
  removed: { bg: 'bg-red-100', text: 'text-red-800', label: 'REMOVED' },
  reordered: { bg: 'bg-violet-100', text: 'text-violet-800', label: 'REORDERED' }
};

export default function HighlightedChangesList({ changes }: HighlightedChangesListProps) {
  if (!changes || changes.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500 shadow-sm">
        No highlighted changes reported.
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 px-5 py-3">
        <h3 className="text-base font-semibold text-slate-800">Highlighted Changes</h3>
        <p className="text-xs text-slate-500">
          Each change is labeled by section and what was done. Apply these to understand the rewrite.
        </p>
      </div>
      <ul className="divide-y divide-slate-100">
        {changes.map((c, i) => {
          const style = TYPE_STYLES[c.type] ?? TYPE_STYLES.modified;
          return (
            <li key={i} className="p-5">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide ${style.bg} ${style.text}`}
                >
                  {style.label}
                </span>
                <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-700">
                  {c.section}
                </span>
                <span className="text-xs text-slate-500">#{i + 1}</span>
              </div>

              <div className="grid gap-2 md:grid-cols-2">
                {c.original && (
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                      Before
                    </p>
                    <p className="mt-1 rounded-md bg-red-50 px-3 py-2 text-sm text-red-900">
                      {c.original}
                    </p>
                  </div>
                )}
                {c.updated && (
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                      After
                    </p>
                    <p className="mt-1 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
                      {c.updated}
                    </p>
                  </div>
                )}
              </div>
              {c.reason && (
                <p className="mt-2 text-xs text-slate-600">
                  <span className="font-semibold text-slate-700">Why:</span> {c.reason}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
