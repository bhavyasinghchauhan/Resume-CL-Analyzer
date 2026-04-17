'use client';

import { useState } from 'react';
import { downloadCoverLetterAsWord } from '@/lib/word-export';

interface CoverLetterDisplayProps {
  letter: string;
}

export default function CoverLetterDisplay({ letter }: CoverLetterDisplayProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(letter);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadWord = () => {
    downloadCoverLetterAsWord(letter, 'cover-letter.doc');
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([letter], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cover-letter.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const wordCount = letter.trim().split(/\s+/).filter(Boolean).length;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3">
        <div>
          <h3 className="text-base font-semibold text-slate-800">Tailored Cover Letter</h3>
          <p className="text-xs text-slate-500">{wordCount} words · European business format</p>
        </div>
        <div className="flex flex-wrap gap-2">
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
      <article className="whitespace-pre-wrap p-6 font-serif text-[15px] leading-relaxed text-slate-800">
        {letter}
      </article>
    </div>
  );
}
