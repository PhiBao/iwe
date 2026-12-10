import { afterEach, describe, expect, it, vi } from 'vitest';
import { chunkText, extractChunk } from '@/worker/llm/extract';
import type { Env } from '@/worker/env';

const env = {
  SANDBASE_API_KEY: 'test',
  LLM_BASE_URL: 'https://llm.test/v1',
  LLM_TEXT_MODEL: 'test-model',
} as unknown as Env;

const members = [{ name: 'Amina Bello' }, { name: 'Tunde Adeyemi' }];
const rounds = [{ idx: 1, dueDate: '2026-10-06' }];

function llmResponse(content: string) {
  return new Response(JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content } }] }), { status: 200 });
}

const good = JSON.stringify({
  transfers: [
    {
      member_name_raw: 'Tunde Adeyemi',
      amount_kobo: 2000000,
      paid_at: '06/10/2026, 09:40',
      bank: 'GTB',
      reference: null,
      transfer_status: 'successful',
      direction: 'incoming',
      confidence: 0.9,
      source_quote: 'I don send my 20k now',
    },
  ],
});

afterEach(() => vi.unstubAllGlobals());

describe('chunkText', () => {
  it('splits on line boundaries under the limit', () => {
    const text = Array.from({ length: 50 }, (_, i) => `line ${i} ${'x'.repeat(20)}`).join('\n');
    const chunks = chunkText(text, 200);
    expect(chunks.length).toBeGreaterThan(1);
    for (const c of chunks) expect(c.length).toBeLessThanOrEqual(200 + 25);
    expect(chunks.join('\n')).toBe(text);
  });

  it('keeps short text whole', () => {
    expect(chunkText('hello', 100)).toEqual(['hello']);
  });
});

describe('extractChunk', () => {
  it('parses valid JSON and normalizes fields', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => llmResponse(good)));
    const transfers = await extractChunk(env, 'Tunde: I don send my 20k now', members, rounds);
    expect(transfers).toHaveLength(1);
    expect(transfers[0]!.amountKobo).toBe(2_000_000);
    expect(transfers[0]!.transferStatus).toBe('successful');
    expect(transfers[0]!.paidAt).toMatch(/^2026-10-06/);
  });

  it('repairs invalid JSON with one retry', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(llmResponse('not json'))
      .mockResolvedValueOnce(llmResponse(good));
    vi.stubGlobal('fetch', fetchMock);
    const transfers = await extractChunk(env, 'evidence', members, rounds);
    expect(transfers).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('fails with a typed error after a failed repair', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => llmResponse('{"wrong": true}')));
    await expect(extractChunk(env, 'evidence', members, rounds)).rejects.toMatchObject({ code: 'llm_invalid' });
  });

  it('keeps only schema fields even if the model returns extras', async () => {
    const withExtras = JSON.stringify({ transfers: [{ ...JSON.parse(good).transfers[0], evil: 'drop me' }], extra: 1 });
    vi.stubGlobal('fetch', vi.fn(async () => llmResponse(withExtras)));
    const transfers = await extractChunk(env, 'evidence', members, rounds);
    expect(transfers[0]).not.toHaveProperty('evil');
  });
});
