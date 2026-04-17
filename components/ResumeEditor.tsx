'use client';

import { useEffect, useMemo, useState } from 'react';
import { downloadResumeAsWord } from '@/lib/word-export';
import type { HighlightedChange } from '@/types';

interface ResumeEditorProps {
  initialText: string;
  changes: string[];
  highlighted: HighlightedChange[];
}

interface HighlightSegment {
  text: string;
  kind: 'plain' | 'highlight';
  changeIndex?: number;
}

function buildHighlightSegments(
  text: string,
  highlighted: HighlightedChange[]
): HighlightSegment[] {
  const targets = highlighted
    .map((h, idx) => ({ snippet: (h.updated || '').trim(), idx }))
    .filter((t) => t.snippet.length >= 8);

  if (targets.length === 0) return [{ text, kind: 'plain' }];

  const segments: HighlightSegment[] = [];
  let cursor = 0;

  const matches: { start: number; end: number; changeIndex: number }[] = [];
  for (const t of targets) {
    const idx = text.indexOf(t.snippet);
    if (idx !== -1) {
      matches.push({ start: idx, end: idx + t.snippet.length, changeIndex: t.idx });
    }
  }
  matches.sort((a, b) => a.start - b.start);

  const nonOverlapping: typeof matches = [];
  let lastEnd = -1;
  for (const m of matches) {
    if (m.start >= lastEnd) {
      nonOverlapping.push(m);
      lastEnd = m.end;
    }
  }

  for (const m of nonOverlapping) {
    if (m.start > cursor) {
      segments.push({ text: text.slice(cursor, m.start), kind: 'plain' });
    }
    segments.push({
      text: text.slice(m.start, m.end),
      kind: 'highlight',
      changeIndex: m.changeIndex
    });
    cursor = m.end;
  }
  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), kind: 'plain' });
  }
  return segments;
}

export default function ResumeEditor({ initialText, changes, highlighted }: ResumeEditorProps) {
  const [text, setText] = useState(initialText);
  const [mode, setMode] = useState<'highlighted' | 'edit'>('highlighted');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setText(initialText);
  }, [initialText]);

  const segments = useMemo(() => buildHighlightSegments(text, highlighted), [text, highlighted]);
  const highlightedCount = segments.filter((s) => s.kind === 'highlight').length;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadWord = () => {
    downloadResumeAsWord(text, 'improved-resume.doc');
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'improved-resume.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3">
          <div>
            <h3 className="text-base font-semibold text-slate-800">Improved Resume</h3>
            <p className="text-xs text-slate-500">
              {highlightedCount > 0
                ? `${highlightedCount} change${highlightedCount === 1 ? '' : 's'} highlighted in yellow`
                : 'No inline highlights available'}
              {' · ATS-optimized · Europass-friendly'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="tablist"
              aria-label="Resume view mode"
              className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-medium"
            >
              <button
                role="tab"
                aria-selected={mode === 'highlighted'}
                onClick={() => setMode('highlighted')}
                className={[
                  'rounded-md px-3 py-1.5 transition',
                  mode === 'highlighted' ? 'bg-white text-slate-900 shadow' : 'text-slate-500'
                ].join(' ')}
              >
                Highlighted
              </button>
              <button
                role="tab"
                aria-selected={mode === 'edit'}
                onClick={() => setMode('edit')}
                className={[
                  'rounded-md px-3 py-1.5 transition',
                  mode === 'edit' ? 'bg-white text-slate-900 shadow' : 'text-slate-500'
                ].join(' ')}
              >
                Edit
              </button>
            </div>
            <button
              onClick={handleCopy}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {copied ? 'Copied!' : 'Copy'}
            </button>
            <button
              onClick={handleDownloadTxt}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              .txt
            </button>
            <button
              onClick={handleDownloadWord}
              className="rounded-md bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700"
            >
              Download Word
            </button>
          </div>
        </div>

        {mode === 'highlighted' ? (
          <pre className="max-h-[620px] overflow-auto whitespace-pre-wrap rounded-b-2xl p-5 font-mono text-sm leading-relaxed text-slate-800">
            {segments.map((seg, i) =>
              seg.kind === 'highlight' ? (
                <mark
                  key={i}
                  title={
                    typeof seg.changeIndex === 'number'
                      ? highlighted[seg.changeIndex]?.reason
                      : undefined
                  }
                  className="rounded bg-yellow-200/80 px-0.5 text-slate-900"
                >
                  {seg.text}
                </mark>
              ) : (
                <span key={i}>{seg.text}</span>
              )
            )}
          </pre>
        ) : (
          <textarea
            aria-label="Improved resume editor"
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="h-[620px] w-full resize-none rounded-b-2xl bg-white p-5 font-mono text-sm leading-relaxed text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
            spellCheck
          />
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-base font-semibold text-slate-800">Summary of Changes</h3>
        <p className="mt-1 text-xs text-slate-500">
          Short overview of what the rewrite improved. Full per-section detail is in the dedicated
          &ldquo;Highlighted changes&rdquo; panel below.
        </p>
        {changes.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">No notable changes were reported.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {changes.map((c, i) => (
              <li key={i} className="flex gap-3 text-sm text-slate-700">
                <span
                  aria-hidden="true"
                  className="mt-1 inline-flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700"
                >
                  {i + 1}
                </span>
                <span>{c}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
