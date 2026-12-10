import { afterEach, describe, expect, it, vi } from 'vitest';
import { extractTransfersFromImage } from '@/worker/llm/extract';
import type { Env } from '@/worker/env';

const env = {
  SANDBASE_API_KEY: 'test',
  LLM_BASE_URL: 'https://llm.test/v1',
  LLM_VISION_MODEL: 'vision-model',
} as unknown as Env;

const members = [{ name: 'Amina Bello' }];
const rounds = [{ idx: 1, dueDate: '2026-10-06' }];

afterEach(() => vi.unstubAllGlobals());

describe('vision extraction', () => {
  it('sends the image as a data URL and parses the transfer', async () => {
    const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body)) as { messages: Array<{ content: unknown }> };
      const parts = body.messages[1]!.content as Array<{ type: string; image_url?: { url: string } }>;
      expect(parts[1]!.type).toBe('image_url');
      expect(parts[1]!.image_url!.url.startsWith('data:image/png;base64,')).toBe(true);
      return new Response(
        JSON.stringify({
          choices: [
            {
              finish_reason: 'stop',
              message: {
                content: JSON.stringify({
                  transfers: [
                    {
                      member_name_raw: 'TUNDE ADEYEMI',
                      amount_kobo: 2000000,
                      paid_at: '2026-10-04T14:31:00',
                      bank: 'GTBank',
                      reference: 'GTB-1',
                      transfer_status: 'successful',
                      direction: 'unknown',
                      confidence: 0.9,
                      source_quote: 'receipt',
                    },
                  ],
                }),
              },
            },
          ],
        }),
        { status: 200 },
      );
    });
    vi.stubGlobal('fetch', fetchMock);
    const bytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
    const transfers = await extractTransfersFromImage(env, bytes, 'image/png', members, rounds);
    expect(transfers[0]!.amountKobo).toBe(2_000_000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
