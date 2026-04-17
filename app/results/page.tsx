'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import ScoreCard from '@/components/ScoreCard';
import FeedbackSection from '@/components/FeedbackSection';
import SummaryReport from '@/components/SummaryReport';
import GenerationOptions from '@/components/GenerationOptions';
import ResumeEditor from '@/components/ResumeEditor';
import CoverLetterDisplay from '@/components/CoverLetterDisplay';
import ComparisonTable from '@/components/ComparisonTable';
import HighlightedChangesList from '@/components/HighlightedChangesList';
import ProgressStepper from '@/components/ProgressStepper';
import Toast from '@/components/Toast';
import type {
  AnalysisResult,
  CompareResult,
  CoverLetterResult,
  FullResults,
  GenerationChoices,
  ProgressStep,
  RewriteResult
} from '@/types';

type SectionKey = 'summary' | 'resume' | 'cover' | 'compare';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || `Request to ${url} failed with ${res.status}`);
  }
  return (await res.json()) as T;
}

export default function ResultsPage() {
  const router = useRouter();
  const [step, setStep] = useState<ProgressStep>('idle');
  const [results, setResults] = useState<FullResults | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [section, setSection] = useState<SectionKey>('summary');
  const [generating, setGenerating] = useState(false);
  const [activeSteps, setActiveSteps] = useState<ProgressStep[]>(['analyzing']);
  const analyzeStarted = useRef(false);
  const inputRef = useRef<{ resumeText: string; jobDescription: string } | null>(null);

  useEffect(() => {
    if (analyzeStarted.current) return;
    analyzeStarted.current = true;

    const cached = sessionStorage.getItem('resumeAnalyzerResults');
    if (cached) {
      try {
        const parsed = JSON.parse(cached) as FullResults;
        setResults(parsed);
        setStep(
          parsed.rewrite || parsed.coverLetter ? 'done' : 'awaiting-choice'
        );
        return;
      } catch {
        sessionStorage.removeItem('resumeAnalyzerResults');
      }
    }

    const raw = sessionStorage.getItem('resumeAnalyzerInput');
    if (!raw) {
      router.replace('/');
      return;
    }

    try {
      inputRef.current = JSON.parse(raw);
    } catch {
      router.replace('/');
      return;
    }

    runAnalyze();

    async function runAnalyze() {
      if (!inputRef.current) return;
      try {
        setStep('analyzing');
        const analysis = await postJson<AnalysisResult>('/api/analyze', {
          resume_text: inputRef.current.resumeText,
          job_description: inputRef.current.jobDescription
        });

        const initial: FullResults = {
          analysis,
          resumeText: inputRef.current.resumeText,
          jobDescription: inputRef.current.jobDescription,
          choices: { rewrite: false, coverLetter: false }
        };
        sessionStorage.setItem('resumeAnalyzerResults', JSON.stringify(initial));
        setResults(initial);
        setStep('awaiting-choice');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Analysis failed.';
        setError(msg);
        setStep('error');
      }
    }
  }, [router]);

  async function handleGenerate(choices: GenerationChoices) {
    if (!results) return;
    if (!choices.rewrite && !choices.coverLetter) return;
    setGenerating(true);
    setError(null);

    const plannedSteps: ProgressStep[] = [];
    if (choices.rewrite) plannedSteps.push('rewriting', 'comparing');
    if (choices.coverLetter) plannedSteps.push('cover-letter');
    setActiveSteps(plannedSteps);

    try {
      let rewrite: RewriteResult | undefined = results.rewrite;
      let coverLetter: CoverLetterResult | undefined = results.coverLetter;
      let comparison: CompareResult | undefined = results.comparison;

      if (choices.rewrite) {
        setStep('rewriting');
        rewrite = await postJson<RewriteResult>('/api/rewrite', {
          resume_text: results.resumeText,
          job_description: results.jobDescription
        });

        setStep('comparing');
        comparison = await postJson<CompareResult>('/api/compare', {
          original_resume: results.resumeText,
          improved_resume: rewrite.improved_resume
        });
      }

      if (choices.coverLetter) {
        setStep('cover-letter');
        coverLetter = await postJson<CoverLetterResult>('/api/cover-letter', {
          resume_text: results.resumeText,
          job_description: results.jobDescription
        });
      }

      const updated: FullResults = {
        ...results,
        rewrite,
        coverLetter,
        comparison,
        choices
      };
      sessionStorage.setItem('resumeAnalyzerResults', JSON.stringify(updated));
      setResults(updated);
      setStep('done');
      if (choices.rewrite) setSection('resume');
      else if (choices.coverLetter) setSection('cover');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Generation failed.';
      setError(msg);
      setStep('awaiting-choice');
    } finally {
      setGenerating(false);
    }
  }

  function handleStartOver() {
    sessionStorage.removeItem('resumeAnalyzerResults');
    sessionStorage.removeItem('resumeAnalyzerInput');
    router.replace('/');
  }

  if (step === 'error') {
    return (
      <div className="container-narrow py-16">
        <div className="mx-auto max-w-xl rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
          <h2 className="text-xl font-semibold text-red-800">Analysis failed</h2>
          <p className="mt-2 text-sm text-red-700">{error}</p>
          <button
            onClick={handleStartOver}
            className="mt-6 inline-flex rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
          >
            Start Over
          </button>
        </div>
      </div>
    );
  }

  if (!results) {
    return (
      <div className="container-narrow py-10">
        <ProgressStepper step={step === 'idle' ? 'analyzing' : step} steps={['analyzing']} />
        <div className="mt-8 grid gap-4">
          <div className="skeleton h-40" />
          <div className="grid gap-4 md:grid-cols-2">
            <div className="skeleton h-64" />
            <div className="skeleton h-64" />
          </div>
          <div className="skeleton h-80" />
        </div>
        <p className="mt-6 text-center text-sm text-slate-500">
          Running professional ATS analysis via local Ollama. Depending on your hardware this takes
          30-90 seconds.
        </p>
      </div>
    );
  }

  const { analysis, rewrite, coverLetter, comparison } = results;
  const hasRewrite = !!rewrite;
  const hasCover = !!coverLetter;

  const sections: { k: SectionKey; l: string; visible: boolean }[] = [
    { k: 'summary', l: 'Summary', visible: true },
    { k: 'resume', l: 'Improved Resume', visible: hasRewrite },
    { k: 'cover', l: 'Cover Letter', visible: hasCover },
    { k: 'compare', l: 'Before / After', visible: hasRewrite }
  ];

  return (
    <div className="container-narrow py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Your Results</h2>
          <p className="mt-1 text-sm text-slate-500">
            {step === 'awaiting-choice'
              ? 'Review the professional assessment, then choose what to generate next.'
              : generating
              ? 'Generating selected outputs…'
              : 'All generated outputs are below. Use the tabs to navigate.'}
          </p>
        </div>
        <button
          onClick={handleStartOver}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Analyze Another Resume
        </button>
      </div>

      {(generating || step === 'rewriting' || step === 'cover-letter' || step === 'comparing') && (
        <div className="mb-6">
          <ProgressStepper step={step} steps={activeSteps} />
        </div>
      )}

      <nav aria-label="Results sections" className="mb-6 flex flex-wrap gap-2">
        {sections
          .filter((t) => t.visible)
          .map((t) => (
            <button
              key={t.k}
              onClick={() => setSection(t.k)}
              className={[
                'rounded-full px-4 py-2 text-sm font-medium transition',
                section === t.k
                  ? 'bg-brand-600 text-white shadow'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              ].join(' ')}
            >
              {t.l}
            </button>
          ))}
      </nav>

      {section === 'summary' && (
        <div className="grid gap-6">
          <ScoreCard score={analysis.score} breakdown={analysis.breakdown} />
          <SummaryReport analysis={analysis} />
          <FeedbackSection analysis={analysis} />
          {(!hasRewrite || !hasCover) && (
            <GenerationOptions onGenerate={handleGenerate} disabled={generating} />
          )}
        </div>
      )}

      {section === 'resume' && hasRewrite && rewrite && (
        <div className="grid gap-6">
          <ResumeEditor
            initialText={rewrite.improved_resume}
            changes={rewrite.changes_made}
            highlighted={rewrite.highlighted_changes}
          />
          <HighlightedChangesList changes={rewrite.highlighted_changes} />
        </div>
      )}

      {section === 'cover' && hasCover && coverLetter && (
        <CoverLetterDisplay letter={coverLetter.cover_letter} />
      )}

      {section === 'compare' && hasRewrite && comparison && (
        <ComparisonTable changes={comparison.changes} />
      )}

      {error && <Toast message={error} kind="error" onClose={() => setError(null)} />}
    </div>
  );
}
