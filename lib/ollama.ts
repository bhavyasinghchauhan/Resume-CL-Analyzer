const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434/api/generate';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'deepseek-r1:8b';

// Idle timeout — fail only if NO new tokens arrive for this many ms.
// As long as the model is producing tokens, generation can run as long as it needs.
const OLLAMA_IDLE_TIMEOUT_MS = Number(process.env.OLLAMA_IDLE_TIMEOUT_MS || 120000); // 2 min

// Hard ceiling — protects against runaway jobs. Set high by default.
const OLLAMA_HARD_TIMEOUT_MS = Number(process.env.OLLAMA_HARD_TIMEOUT_MS || 1800000); // 30 min

// How long Ollama keeps the model loaded between calls (avoids reload cost per endpoint).
const OLLAMA_KEEP_ALIVE = process.env.OLLAMA_KEEP_ALIVE || '30m';

export class OllamaError extends Error {
  code: string;
  constructor(message: string, code: string) {
    super(message);
    this.code = code;
    this.name = 'OllamaError';
  }
}

export function stripThinking(text: string): string {
  return text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
}

export function parseAIResponse<T = unknown>(rawResponse: string): T {
  if (!rawResponse || typeof rawResponse !== 'string') {
    throw new OllamaError('Empty AI response', 'EMPTY_RESPONSE');
  }

  let cleaned = stripThinking(rawResponse);
  cleaned = cleaned.replace(/```json\s*/gi, '').replace(/```\s*/g, '');

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const repaired = repairJson(cleaned);
    try {
      return JSON.parse(repaired) as T;
    } catch (err) {
      console.error('AI JSON parse failed:', err, '\nraw:', rawResponse.slice(0, 500));
      throw new OllamaError('AI response was not valid JSON', 'PARSING_FAILED');
    }
  }
}

function repairJson(text: string): string {
  let out = text.replace(/,\s*([}\]])/g, '$1');
  out = out.replace(/([{,]\s*)([A-Za-z_][A-Za-z0-9_]*)\s*:/g, '$1"$2":');
  return out;
}

interface StreamingOptions {
  idleTimeoutMs?: number;
  hardTimeoutMs?: number;
  numPredict?: number;
}

/**
 * Stream tokens from Ollama. Two independent timeouts:
 *   - idleTimeoutMs: reset on every new token; fires only if the model truly stalls.
 *   - hardTimeoutMs: absolute ceiling for a single call.
 *
 * This avoids the classic "rewrite is slow on CPU and the request gets killed
 * while the model is still generating" failure mode of a fixed total timeout.
 */
async function callOllamaStreaming(prompt: string, opts: StreamingOptions = {}): Promise<string> {
  const idleTimeoutMs = opts.idleTimeoutMs ?? OLLAMA_IDLE_TIMEOUT_MS;
  const hardTimeoutMs = opts.hardTimeoutMs ?? OLLAMA_HARD_TIMEOUT_MS;
  const numPredict = opts.numPredict ?? 4096;

  const controller = new AbortController();
  let idleTimer: ReturnType<typeof setTimeout> | null = null;
  let hardTimer: ReturnType<typeof setTimeout> | null = null;
  let failureReason: 'idle-timeout' | 'hard-timeout' | null = null;

  const resetIdleTimer = () => {
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      failureReason = 'idle-timeout';
      controller.abort();
    }, idleTimeoutMs);
  };

  hardTimer = setTimeout(() => {
    failureReason = 'hard-timeout';
    controller.abort();
  }, hardTimeoutMs);
  resetIdleTimer();

  let response: Response;
  try {
    response = await fetch(OLLAMA_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        prompt,
        stream: true,
        format: 'json',
        keep_alive: OLLAMA_KEEP_ALIVE,
        options: {
          temperature: 0.2,
          num_ctx: 8192,
          num_predict: numPredict
        }
      }),
      signal: controller.signal
    });
  } catch (err) {
    if (idleTimer) clearTimeout(idleTimer);
    if (hardTimer) clearTimeout(hardTimer);
    if (err instanceof Error && err.name === 'AbortError') {
      throw new OllamaError(
        failureReason === 'hard-timeout'
          ? `Ollama exceeded the hard ceiling of ${Math.round(hardTimeoutMs / 1000)}s.`
          : 'Ollama never started responding.',
        'TIMEOUT'
      );
    }
    if (err instanceof TypeError && /fetch failed|ECONNREFUSED/i.test(String(err))) {
      throw new OllamaError(
        'Ollama is not running. Please start Ollama and try again.',
        'OLLAMA_NOT_RUNNING'
      );
    }
    throw err;
  }

  if (!response.ok) {
    if (idleTimer) clearTimeout(idleTimer);
    if (hardTimer) clearTimeout(hardTimer);
    const text = await response.text().catch(() => '');
    if (response.status === 404) {
      throw new OllamaError(
        `Model "${OLLAMA_MODEL}" not found. Run: ollama pull ${OLLAMA_MODEL}`,
        'MODEL_NOT_FOUND'
      );
    }
    throw new OllamaError(`Ollama returned ${response.status}: ${text}`, 'OLLAMA_HTTP_ERROR');
  }

  if (!response.body) {
    if (idleTimer) clearTimeout(idleTimer);
    if (hardTimer) clearTimeout(hardTimer);
    throw new OllamaError('Ollama response has no body', 'EMPTY_RESPONSE');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';
  let sawDone = false;
  let lastLogAt = Date.now();

  try {
    while (true) {
      let chunk: ReadableStreamReadResult<Uint8Array>;
      try {
        chunk = await reader.read();
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          throw new OllamaError(
            failureReason === 'hard-timeout'
              ? `Ollama exceeded the hard ceiling of ${Math.round(hardTimeoutMs / 1000)}s.`
              : `Ollama stalled with no new tokens for ${Math.round(idleTimeoutMs / 1000)}s.`,
            'TIMEOUT'
          );
        }
        throw err;
      }

      if (chunk.done) break;

      resetIdleTimer();
      buffer += decoder.decode(chunk.value, { stream: true });

      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          const obj = JSON.parse(trimmed) as {
            response?: string;
            done?: boolean;
            error?: string;
          };
          if (obj.error) {
            throw new OllamaError(`Ollama error: ${obj.error}`, 'OLLAMA_STREAM_ERROR');
          }
          if (typeof obj.response === 'string') fullText += obj.response;
          if (obj.done) sawDone = true;
        } catch (err) {
          if (err instanceof OllamaError) throw err;
          // Non-JSON line in stream — ignore rather than fail.
        }
      }

      if (process.env.OLLAMA_LOG_PROGRESS === '1' && Date.now() - lastLogAt > 10000) {
        console.log(`[ollama] streaming… ${fullText.length} chars so far`);
        lastLogAt = Date.now();
      }

      if (sawDone) break;
    }

    if (buffer.trim()) {
      try {
        const obj = JSON.parse(buffer) as { response?: string };
        if (typeof obj.response === 'string') fullText += obj.response;
      } catch {
        // Ignore trailing partial.
      }
    }
  } finally {
    if (idleTimer) clearTimeout(idleTimer);
    if (hardTimer) clearTimeout(hardTimer);
    try {
      reader.releaseLock();
    } catch {
      // ignore
    }
  }

  if (!fullText) {
    throw new OllamaError('Ollama returned no text', 'EMPTY_RESPONSE');
  }
  return fullText;
}

export interface CallOptions extends StreamingOptions {
  maxRetries?: number;
}

export async function callOllamaWithRetry<T = unknown>(
  prompt: string,
  opts: CallOptions = {}
): Promise<T> {
  const maxRetries = opts.maxRetries ?? 2;
  let lastError: unknown;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const raw = await callOllamaStreaming(prompt, opts);
      return parseAIResponse<T>(raw);
    } catch (err) {
      lastError = err;

      // Don't retry on things that will deterministically fail again.
      if (err instanceof OllamaError) {
        if (
          err.code === 'OLLAMA_NOT_RUNNING' ||
          err.code === 'MODEL_NOT_FOUND' ||
          err.code === 'TIMEOUT'
        ) {
          throw err;
        }
      }

      if (attempt < maxRetries - 1) {
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
      }
    }
  }

  if (lastError instanceof OllamaError) throw lastError;
  throw new OllamaError('Ollama request failed after retries', 'UNKNOWN');
}

export function toApiError(err: unknown): { status: number; body: { error: string; code: string } } {
  if (err instanceof OllamaError) {
    const status =
      err.code === 'OLLAMA_NOT_RUNNING'
        ? 503
        : err.code === 'MODEL_NOT_FOUND'
        ? 503
        : err.code === 'TIMEOUT'
        ? 504
        : err.code === 'PARSING_FAILED'
        ? 502
        : 500;
    return { status, body: { error: err.message, code: err.code } };
  }
  const message = err instanceof Error ? err.message : 'Unknown error';
  return { status: 500, body: { error: message, code: 'UNKNOWN' } };
}
