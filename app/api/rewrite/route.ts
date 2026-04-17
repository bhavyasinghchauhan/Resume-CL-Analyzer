import { NextRequest, NextResponse } from 'next/server';
import { callOllamaWithRetry, toApiError } from '@/lib/ollama';
import { buildRewritePrompt } from '@/lib/prompts';
import type {
  HighlightChangeType,
  HighlightedChange,
  OllamaRequest,
  RewriteResult
} from '@/types';

export const runtime = 'nodejs';
// Rewrite produces the longest output of any endpoint and is the most CPU-heavy.
// Give it headroom: up to 30 min total, 3 min idle between tokens.
export const maxDuration = 1800;

const ALLOWED_SECTIONS = new Set([
  'Summary',
  'Skills',
  'Experience',
  'Education',
  'Certifications',
  'Languages',
  'Contact',
  'Format'
]);
const ALLOWED_TYPES = new Set<HighlightChangeType>(['added', 'modified', 'removed', 'reordered']);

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

    const prompt = buildRewritePrompt(resume_text, job_description);
    const result = await callOllamaWithRetry<RewriteResult>(prompt, {
      idleTimeoutMs: 180000, // 3 min of no tokens = real stall
      hardTimeoutMs: 1_800_000, // 30 min absolute ceiling
      numPredict: 6144, // allow long rewrites
      maxRetries: 1 // rewrites are expensive; don't silently retry
    });

    const improved =
      typeof result.improved_resume === 'string' ? result.improved_resume.trim() : '';

    if (!improved) {
      return NextResponse.json(
        { error: 'AI returned an empty rewrite. Please try again.', code: 'EMPTY_REWRITE' },
        { status: 502 }
      );
    }

    const highlighted: HighlightedChange[] = Array.isArray(result.highlighted_changes)
      ? result.highlighted_changes
          .map((raw) => {
            const r = raw as Partial<HighlightedChange>;
            const sectionRaw = typeof r.section === 'string' ? r.section.trim() : '';
            const section = ALLOWED_SECTIONS.has(sectionRaw) ? sectionRaw : 'Format';
            const typeRaw = typeof r.type === 'string' ? (r.type.trim() as HighlightChangeType) : 'modified';
            const type = ALLOWED_TYPES.has(typeRaw) ? typeRaw : 'modified';
            return {
              section,
              type,
              original: typeof r.original === 'string' ? r.original.trim() : '',
              updated: typeof r.updated === 'string' ? r.updated.trim() : '',
              reason: typeof r.reason === 'string' ? r.reason.trim() : ''
            } satisfies HighlightedChange;
          })
          .filter((c) => c.reason.length > 0 && (c.original.length > 0 || c.updated.length > 0))
      : [];

    const sanitized: RewriteResult = {
      improved_resume: improved,
      changes_made: Array.isArray(result.changes_made)
        ? result.changes_made
            .filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
            .map((c) => c.trim())
        : [],
      highlighted_changes: highlighted
    };

    return NextResponse.json(sanitized);
  } catch (err) {
    const { status, body } = toApiError(err);
    return NextResponse.json(body, { status });
  }
}
