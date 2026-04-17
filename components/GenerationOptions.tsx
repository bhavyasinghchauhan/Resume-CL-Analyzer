'use client';

import { useState } from 'react';
import type { GenerationChoices } from '@/types';

interface GenerationOptionsProps {
  onGenerate: (choices: GenerationChoices) => void;
  disabled?: boolean;
}

export default function GenerationOptions({ onGenerate, disabled }: GenerationOptionsProps) {
  const [rewrite, setRewrite] = useState(true);
  const [coverLetter, setCoverLetter] = useState(true);

  const canSubmit = !disabled && (rewrite || coverLetter);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-slate-900">Next steps</h3>
        <p className="text-sm text-slate-600">
          Pick what you&apos;d like the AI to generate next. You can download each as an editable Word
          document.
        </p>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2">
        <label
          className={[
            'flex cursor-pointer items-start gap-3 rounded-xl border-2 p-4 transition',
            rewrite ? 'border-brand-500 bg-brand-50' : 'border-slate-200 bg-white hover:border-slate-300'
          ].join(' ')}
        >
          <input
            type="checkbox"
            checked={rewrite}
            onChange={(e) => setRewrite(e.target.checked)}
            disabled={disabled}
            className="mt-1 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
            aria-label="Rewrite my resume"
          />
          <div>
            <p className="text-sm font-semibold text-slate-900">Rewrite my resume</p>
            <p className="mt-1 text-xs text-slate-600">
              ATS-optimized rewrite with highlighted changes, new structure, quantified achievements, and a
              Word download.
            </p>
          </div>
        </label>

        <label
          className={[
            'flex cursor-pointer items-start gap-3 rounded-xl border-2 p-4 transition',
            coverLetter ? 'border-brand-500 bg-brand-50' : 'border-slate-200 bg-white hover:border-slate-300'
          ].join(' ')}
        >
          <input
            type="checkbox"
            checked={coverLetter}
            onChange={(e) => setCoverLetter(e.target.checked)}
            disabled={disabled}
            className="mt-1 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
            aria-label="Generate a cover letter"
          />
          <div>
            <p className="text-sm font-semibold text-slate-900">Generate a cover letter</p>
            <p className="mt-1 text-xs text-slate-600">
              European business-format cover letter (280-380 words) tailored to this job, with a Word
              download.
            </p>
          </div>
        </label>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
        <p className="text-xs text-slate-500">
          {rewrite && coverLetter
            ? 'Both selected — this usually takes 2-4 minutes on CPU.'
            : rewrite
            ? 'Rewrite only — usually 1-2 minutes on CPU.'
            : coverLetter
            ? 'Cover letter only — usually under a minute on CPU.'
            : 'Select at least one option to continue.'}
        </p>
        <button
          onClick={() => onGenerate({ rewrite, coverLetter })}
          disabled={!canSubmit}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          Generate selected
          <svg
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
          </svg>
        </button>
      </div>
    </div>
  );
}
