import { NextRequest, NextResponse } from 'next/server';
import { callOllamaWithRetry, toApiError } from '@/lib/ollama';
import { buildComparePrompt } from '@/lib/prompts';
import type { CompareChange, CompareResult } from '@/types';

export const runtime = 'nodejs';
export const maxDuration = 900;

interface CompareRequest {
  original_resume: string;
  improved_resume: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<CompareRequest>;
    const original = (body.original_resume || '').trim();
    const improved = (body.improved_resume || '').trim();

    if (!original || !improved) {
      return NextResponse.json(
        {
          error: 'original_resume and improved_resume are required',
          code: 'BAD_REQUEST'
        },
        { status: 400 }
      );
    }

    const prompt = buildComparePrompt(original, improved);
    const result = await callOllamaWithRetry<CompareResult>(prompt, {
      idleTimeoutMs: 120000,
      hardTimeoutMs: 900_000,
      numPredict: 3072,
      maxRetries: 1
    });

    const changes: CompareChange[] = Array.isArray(result.changes)
      ? result.changes
          .filter(
            (c): c is CompareChange =>
              c != null &&
              typeof (c as CompareChange).original === 'string' &&
              typeof (c as CompareChange).updated === 'string' &&
              typeof (c as CompareChange).reason === 'string'
          )
          .map((c) => ({
            original: c.original.trim(),
            updated: c.updated.trim(),
            reason: c.reason.trim()
          }))
      : [];

    return NextResponse.json({ changes } satisfies CompareResult);
  } catch (err) {
    const { status, body } = toApiError(err);
    return NextResponse.json(body, { status });
  }
}
