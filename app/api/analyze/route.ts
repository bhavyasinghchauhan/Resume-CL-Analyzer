import { NextRequest, NextResponse } from 'next/server';
import { callOllamaWithRetry, toApiError } from '@/lib/ollama';
import { buildAnalyzePrompt } from '@/lib/prompts';
import type { AnalysisResult, OllamaRequest } from '@/types';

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

    const prompt = buildAnalyzePrompt(resume_text, job_description);
    const result = await callOllamaWithRetry<AnalysisResult>(prompt, {
      idleTimeoutMs: 120000,
      hardTimeoutMs: 900_000,
      numPredict: 3072,
      maxRetries: 2
    });

    const breakdown = {
      grammar: clamp(result.breakdown?.grammar, 0, 20),
      keywords: clamp(result.breakdown?.keywords, 0, 30),
      skills: clamp(result.breakdown?.skills, 0, 25),
      experience: clamp(result.breakdown?.experience, 0, 15),
      format: clamp(result.breakdown?.format, 0, 10)
    };
    const score = clamp(
      typeof result.score === 'number'
        ? result.score
        : breakdown.grammar +
            breakdown.keywords +
            breakdown.skills +
            breakdown.experience +
            breakdown.format,
      0,
      100
    );

    const sanitized: AnalysisResult = {
      score,
      breakdown,
      summary: asString(result.summary),
      job_fit: asString(result.job_fit),
      format_assessment: asString(result.format_assessment),
      missing_keywords: asStringArray(result.missing_keywords),
      weak_points: asStringArray(result.weak_points),
      improvements: asStringArray(result.improvements),
      format_issues: asStringArray(result.format_issues),
      must_do_changes: asStringArray(result.must_do_changes)
    };

    return NextResponse.json(sanitized);
  } catch (err) {
    const { status, body } = toApiError(err);
    return NextResponse.json(body, { status });
  }
}

function clamp(value: unknown, min: number, max: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v) => typeof v === 'string' && v.trim().length > 0).map((v) => v.trim());
}
