'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import FileUpload from '@/components/FileUpload';
import Toast from '@/components/Toast';

type InputMode = 'upload' | 'paste';

export default function HomePage() {
  const router = useRouter();
  const [mode, setMode] = useState<InputMode>('upload');
  const [file, setFile] = useState<File | null>(null);
  const [pastedResume, setPastedResume] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [progressMsg, setProgressMsg] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const canSubmit = (() => {
    if (submitting) return false;
    if (!jobDescription.trim()) return false;
    if (mode === 'upload') return !!file;
    return pastedResume.trim().length > 50;
  })();

  async function handleSubmit() {
    setToast(null);
    setSubmitting(true);
    try {
      let resumeText = '';
      if (mode === 'upload' && file) {
        setProgressMsg('Extracting text from PDF...');
        const formData = new FormData();
        formData.append('file', file);
        const res = await fetch('/api/parse-pdf', { method: 'POST', body: formData });
        if (!res.ok) {
          const err = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(err.error || 'Failed to read PDF.');
        }
        const json = (await res.json()) as { text: string };
        resumeText = json.text;
      } else {
        resumeText = pastedResume.trim();
      }

      if (!resumeText || resumeText.length < 50) {
        throw new Error('Resume text is too short. Please provide a fuller resume.');
      }

      sessionStorage.setItem(
        'resumeAnalyzerInput',
        JSON.stringify({ resumeText, jobDescription: jobDescription.trim() })
      );
      sessionStorage.removeItem('resumeAnalyzerResults');
      router.push('/results');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Something went wrong.';
      setToast(msg);
      setSubmitting(false);
      setProgressMsg(null);
    }
  }

  return (
    <div className="container-narrow py-10">
      <section className="mx-auto max-w-3xl text-center">
        <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Beat the ATS. Land the interview.
        </h2>
        <p className="mt-3 text-base text-slate-600">
          Upload your resume, paste a job description, and get a tailored ATS score, an optimized
          rewrite, and a ready-to-send cover letter — all generated locally by your own Ollama
          DeepSeek-R1 model.
        </p>
      </section>

      <section className="mt-10 grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-800">1. Your resume</h3>
            <div
              role="tablist"
              aria-label="Resume input mode"
              className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-medium"
            >
              <button
                role="tab"
                aria-selected={mode === 'upload'}
                onClick={() => setMode('upload')}
                className={[
                  'rounded-md px-3 py-1.5 transition',
                  mode === 'upload' ? 'bg-white text-slate-900 shadow' : 'text-slate-500'
                ].join(' ')}
              >
                Upload PDF
              </button>
              <button
                role="tab"
                aria-selected={mode === 'paste'}
                onClick={() => setMode('paste')}
                className={[
                  'rounded-md px-3 py-1.5 transition',
                  mode === 'paste' ? 'bg-white text-slate-900 shadow' : 'text-slate-500'
                ].join(' ')}
              >
                Paste Text
              </button>
            </div>
          </div>

          {mode === 'upload' ? (
            <FileUpload
              onFileSelected={setFile}
              disabled={submitting}
              fileName={file?.name || null}
            />
          ) : (
            <textarea
              aria-label="Paste resume text"
              value={pastedResume}
              onChange={(e) => setPastedResume(e.target.value)}
              placeholder="Paste your full resume text here..."
              disabled={submitting}
              className="h-64 w-full resize-y rounded-xl border border-slate-300 bg-white p-4 font-mono text-sm text-slate-800 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 disabled:opacity-60"
            />
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="mb-4 text-lg font-semibold text-slate-800">2. Job description</h3>
          <textarea
            aria-label="Paste job description"
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste the full job description you're applying to..."
            disabled={submitting}
            className="h-64 w-full resize-y rounded-xl border border-slate-300 bg-white p-4 font-mono text-sm text-slate-800 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 disabled:opacity-60"
          />
        </div>
      </section>

      <section className="mt-8 flex flex-col items-center gap-4">
        <button
          onClick={handleSubmit}
          disabled={!canSubmit}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-8 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {submitting ? (
            <>
              <svg
                className="h-5 w-5 animate-spin"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
                <path
                  d="M4 12a8 8 0 018-8"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  className="opacity-75"
                />
              </svg>
              {progressMsg || 'Working...'}
            </>
          ) : (
            <>Analyze Resume</>
          )}
        </button>
        {!canSubmit && !submitting && (
          <p className="text-xs text-slate-500">
            Provide a resume (PDF or pasted text ≥ 50 chars) and a job description to continue.
          </p>
        )}
      </section>

      {toast && <Toast message={toast} kind="error" onClose={() => setToast(null)} />}
    </div>
  );
}
