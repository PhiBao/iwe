/**
 * Real check for the receipt reader. Uses the product's prompt and schema
 * against the SandBase vision model. Requires SANDBASE_API_KEY.
 *
 *   SANDBASE_API_KEY=... pnpm tsx scripts/vision-check.ts
 */
import { readFileSync } from 'node:fs';
import { extractionResultSchema } from '../src/shared/schemas';
import { EXTRACTION_SYSTEM, VISION_USER_TEXT } from '../src/worker/llm/prompts';

const KEY = process.env.SANDBASE_API_KEY;
const MODEL = process.env.LLM_VISION_MODEL ?? 'google/gemini-4-carbon';
const BASE = process.env.LLM_BASE_URL ?? 'https://api.sandbase.ai/v1';
if (!KEY) {
  console.error('SANDBASE_API_KEY is not set');
  process.exit(2);
}

async function readReceipt(path: string) {
  const b64 = readFileSync(path).toString('base64');
  const res = await fetch(`${BASE}/chat/completions`, {
    method: 'POST',
    headers: { authorization: `Bearer ${KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0,
      max_tokens: 4000,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: EXTRACTION_SYSTEM },
        {
          role: 'user',
          content: [
            { type: 'text', text: VISION_USER_TEXT },
            { type: 'image_url', image_url: { url: `data:image/png;base64,${b64}` } },
          ],
        },
      ],
    }),
  });
  const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
  const content = json.choices?.[0]?.message?.content ?? '';
  return extractionResultSchema.parse(JSON.parse(content)).transfers[0];
}

const cases = [
  { path: 'fixtures/receipts/gtb-20000.png', amount: 2_000_000, status: 'successful' },
  { path: 'fixtures/receipts/failed-20000.png', amount: 2_000_000, status: 'failed' },
];

let failed = 0;
for (const c of cases) {
  const t = await readReceipt(c.path);
  const ok = t?.amount_kobo === c.amount && t?.transfer_status === c.status;
  if (!ok) failed++;
  console.log(`${c.path}: amount=${t?.amount_kobo} status=${t?.transfer_status} ${ok ? 'PASS' : 'FAIL'}`);
}
process.exit(failed ? 1 : 0);
