import { NextRequest, NextResponse } from 'next/server';
import { callOllamaWithRetry, toApiError } from '@/lib/ollama';
import { buildCoverLetterPrompt } from '@/lib/prompts';
import type { CoverLetterResult, OllamaRequest } from '@/types';

export const runtime = 'nodejs';
export const maxDuration = 900;

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<OllamaRequest>;
    const resume_text = (body.resume_text || '').trim();
    const job_description = (body.job_description || '').trim();

    if (!resume_text || !job_description) {
      return NextResponse.json(
        { error: 'resume_text and job_description are required', code: 'BAD_REQUEST' },
        { status: 400 }
      );
    }

    const prompt = buildCoverLetterPrompt(resume_text, job_description);
    const result = await callOllamaWithRetry<CoverLetterResult>(prompt, {
      idleTimeoutMs: 120000,
      hardTimeoutMs: 900_000,
      numPredict: 2048,
      maxRetries: 1
    });

    const letter = typeof result.cover_letter === 'string' ? result.cover_letter.trim() : '';
    if (!letter) {
      return NextResponse.json(
        { error: 'AI returned an empty cover letter. Please try again.', code: 'EMPTY_LETTER' },
        { status: 502 }
      );
    }

    return NextResponse.json({ cover_letter: letter } satisfies CoverLetterResult);
  } catch (err) {
    const { status, body } = toApiError(err);
    return NextResponse.json(body, { status });
  }
}
