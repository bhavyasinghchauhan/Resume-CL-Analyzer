'use client';

import { useState } from 'react';
import type { AnalysisResult } from '@/types';

interface FeedbackSectionProps {
  analysis: AnalysisResult;
}

type TabKey = 'missing' | 'weak' | 'improvements' | 'format';

const TABS: { key: TabKey; label: string; field: keyof AnalysisResult }[] = [
  { key: 'missing', label: 'Missing Keywords', field: 'missing_keywords' },
  { key: 'weak', label: 'Weak Points', field: 'weak_points' },
  { key: 'improvements', label: 'Improvements', field: 'improvements' },
  { key: 'format', label: 'Format Issues', field: 'format_issues' }
];

export default function FeedbackSection({ analysis }: FeedbackSectionProps) {
  const [active, setActive] = useState<TabKey>('missing');

  const activeTab = TABS.find((t) => t.key === active)!;
  const items = (analysis[activeTab.field] as string[]) || [];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap border-b border-slate-200" role="tablist">
        {TABS.map((tab) => {
          const count = (analysis[tab.field] as string[]).length;
          const isActive = tab.key === active;
          return (
            <button
              key={tab.key}
              role="tab"
              aria-selected={isActive}
              onClick={() => setActive(tab.key)}
              className={[
                'flex items-center gap-2 px-5 py-3 text-sm font-medium transition',
                isActive
                  ? 'border-b-2 border-brand-500 text-brand-700'
                  : 'text-slate-600 hover:text-slate-900'
              ].join(' ')}
            >
              {tab.label}
              <span
                className={[
                  'rounded-full px-2 py-0.5 text-xs',
                  isActive ? 'bg-brand-100 text-brand-700' : 'bg-slate-100 text-slate-600'
                ].join(' ')}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
      <div className="p-6" role="tabpanel">
        {items.length === 0 ? (
          <p className="text-sm text-slate-500">No items in this category — nice work.</p>
        ) : active === 'missing' ? (
          <div className="flex flex-wrap gap-2">
            {items.map((kw, i) => (
              <span
                key={i}
                className="rounded-full border border-red-200 bg-red-50 px-3 py-1 text-sm font-medium text-red-700"
              >
                {kw}
              </span>
            ))}
          </div>
        ) : (
          <ul className="space-y-2">
            {items.map((item, i) => (
              <li key={i} className="flex gap-3 text-sm text-slate-700">
                <span
                  aria-hidden="true"
                  className="mt-1 inline-block h-2 w-2 flex-shrink-0 rounded-full bg-brand-500"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
