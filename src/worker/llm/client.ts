import type { Env } from '../env';
import { AppError } from '../middleware/errors';

export type LlmContentPart = { type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } };
export interface LlmMessage {
  role: 'system' | 'user' | 'assistant';
  content: string | LlmContentPart[];
}

/** OpenAI-compatible call to the SandBase model gateway. */
export async function callLLM(env: Env, opts: { model: string; messages: LlmMessage[]; maxTokens?: number }): Promise<string> {
  if (!env.SANDBASE_API_KEY) throw new AppError(500, 'llm_unconfigured', 'The reader is not configured');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60_000);
  try {
    const res = await fetch(`${env.LLM_BASE_URL ?? 'https://api.sandbase.ai/v1'}/chat/completions`, {
      method: 'POST',
      signal: controller.signal,
      headers: { authorization: `Bearer ${env.SANDBASE_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        model: opts.model,
        messages: opts.messages,
        temperature: 0,
        response_format: { type: 'json_object' },
        max_tokens: opts.maxTokens ?? 4000,
      }),
    });
    if (!res.ok) {
      const body = await res.text();
      throw new AppError(502, 'llm_error', `The reader could not answer (${res.status}): ${body.slice(0, 160)}`);
    }
    const json = (await res.json()) as {
      choices?: Array<{ finish_reason?: string; message?: { content?: string } }>;
    };
    const content = json.choices?.[0]?.message?.content ?? '';
    if (!content.trim()) {
      throw new AppError(502, 'llm_empty', `The reader returned nothing (${json.choices?.[0]?.finish_reason ?? 'unknown'})`);
    }
    return content;
  } catch (err) {
    if (err instanceof AppError) throw err;
    if ((err as Error).name === 'AbortError') throw new AppError(504, 'llm_timeout', 'The reader took too long. Try again.');
    throw new AppError(502, 'llm_unreachable', 'The reader is unreachable. Try again.');
  } finally {
    clearTimeout(timer);
  }
}
