'use client';

import type { AnalysisResult } from '@/types';

interface SummaryReportProps {
  analysis: AnalysisResult;
}

export default function SummaryReport({ analysis }: SummaryReportProps) {
  const { summary, job_fit, format_assessment, missing_keywords, weak_points, must_do_changes, format_issues } =
    analysis;

  return (
    <div className="grid gap-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-brand-100 text-brand-700">
            <svg
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m-6-8h6M5 6h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2z" />
            </svg>
          </span>
          <h3 className="text-lg font-semibold text-slate-900">Recruiter&apos;s Verdict</h3>
        </div>
        {summary ? (
          <p className="mt-3 text-[15px] leading-relaxed text-slate-700">{summary}</p>
        ) : (
          <p className="mt-3 text-sm text-slate-500">No summary produced.</p>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900">Job Fit</h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">
            {job_fit || '—'}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900">Format / ATS Parseability</h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">
            {format_assessment || '—'}
          </p>
          {format_issues.length > 0 && (
            <ul className="mt-3 space-y-1 text-sm text-slate-700">
              {format_issues.map((issue, i) => (
                <li key={i} className="flex gap-2">
                  <span className="mt-1.5 inline-block h-1.5 w-1.5 flex-shrink-0 rounded-full bg-amber-500" />
                  <span>{issue}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-red-200 bg-red-50/50 p-6 shadow-sm">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-red-100 text-red-700">
            <svg
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            </svg>
          </span>
          <h3 className="text-lg font-semibold text-slate-900">Must-Do Changes</h3>
        </div>
        {must_do_changes.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">No critical changes identified.</p>
        ) : (
          <ol className="mt-3 space-y-2">
            {must_do_changes.map((item, i) => (
              <li key={i} className="flex gap-3 text-sm text-slate-800">
                <span className="mt-0.5 inline-flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white">
                  {i + 1}
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900">Weak Points</h3>
          {weak_points.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">None reported.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {weak_points.map((w, i) => (
                <li key={i} className="flex gap-2 text-sm text-slate-700">
                  <span className="mt-1.5 inline-block h-1.5 w-1.5 flex-shrink-0 rounded-full bg-orange-500" />
                  <span>{w}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900">Missing Keywords</h3>
          {missing_keywords.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">All key terms are covered — excellent.</p>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2">
              {missing_keywords.map((kw, i) => (
                <span
                  key={i}
                  className="rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-medium text-red-700"
                >
                  {kw}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
