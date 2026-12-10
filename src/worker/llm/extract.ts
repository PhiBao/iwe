import { LIMITS } from '@/shared/constants';
import { parseFlexibleDate } from '@/shared/dates';
import { ulid } from '@/shared/ids';
import { extractionResultSchema } from '@/shared/schemas';
import type { ExtractedTransfer } from '@/shared/types';
import { getEvidence, listMembers, listRounds } from '../db/queries';
import type { Env } from '../env';
import { AppError } from '../middleware/errors';
import { enforceRateLimit } from '../middleware/rate-limit';
import { redactPII } from '../services/redact';
import { callLLM } from './client';
import { buildExtractionUser, EXTRACTION_SYSTEM } from './prompts';

export function chunkText(text: string, size: number): string[] {
  if (text.length <= size) return [text];
  const chunks: string[] = [];
  let current = '';
  for (const line of text.split('\n')) {
    if (current && current.length + line.length + 1 > size) {
      chunks.push(current);
      current = '';
    }
    current += (current ? '\n' : '') + line;
  }
  if (current.trim()) chunks.push(current);
  return chunks;
}

function parseExtraction(raw: string): { ok: true; transfers: ExtractedTransfer[] } | { ok: false; error: string } {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'not valid JSON' };
  }
  const parsed = extractionResultSchema.safeParse(json);
  if (!parsed.success) {
    const error = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ').slice(0, 300);
    return { ok: false, error };
  }
  return {
    ok: true,
    transfers: parsed.data.transfers.map((t) => ({
      memberNameRaw: t.member_name_raw,
      amountKobo: t.amount_kobo,
      paidAt: parseFlexibleDate(t.paid_at),
      bank: t.bank,
      reference: t.reference,
      transferStatus: t.transfer_status,
      direction: t.direction,
      confidence: t.confidence,
      sourceQuote: t.source_quote,
    })),
  };
}

export async function extractChunk(
  env: Env,
  evidenceText: string,
  members: Array<{ name: string }>,
  rounds: Array<{ idx: number; dueDate: string }>,
): Promise<ExtractedTransfer[]> {
  const model = env.LLM_TEXT_MODEL ?? 'deepseek/deepseek-v4-flash';
  const messages = [
    { role: 'system' as const, content: EXTRACTION_SYSTEM },
    { role: 'user' as const, content: buildExtractionUser({ evidenceText, members, rounds }) },
  ];
  const first = await callLLM(env, { model, messages });
  const parsed = parseExtraction(first);
  if (parsed.ok) return parsed.transfers;

  const repaired = await callLLM(env, {
    model,
    messages: [
      ...messages,
      { role: 'assistant' as const, content: first },
      { role: 'user' as const, content: `That JSON was invalid: ${parsed.error}. Return the corrected JSON object only.` },
    ],
  });
  const second = parseExtraction(repaired);
  if (!second.ok) throw new AppError(502, 'llm_invalid', 'The reader returned unusable data. Add the evidence manually.');
  return second.transfers;
}

export async function extractTransfers(
  env: Env,
  evidenceText: string,
  members: Array<{ name: string }>,
  rounds: Array<{ idx: number; dueDate: string }>,
): Promise<ExtractedTransfer[]> {
  const chunks = chunkText(redactPII(evidenceText), LIMITS.chunkChars);
  const all: ExtractedTransfer[] = [];
  for (const chunk of chunks) all.push(...(await extractChunk(env, chunk, members, rounds)));
  const seen = new Set<string>();
  return all.filter((t) => {
    const key = `${t.amountKobo}|${t.reference}|${t.memberNameRaw}|${t.paidAt}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export async function extractFromEvidence(
  env: Env,
  db: D1Database,
  circleId: string,
  evidenceId: string,
): Promise<{ proposals: number }> {
  const evidence = await getEvidence(db, evidenceId);
  if (!evidence || evidence.circle_id !== circleId) throw new AppError(404, 'not_found', 'Evidence not found');
  if (evidence.kind !== 'text') throw new AppError(400, 'not_text', 'This evidence is an image; use the receipt reader');
  await enforceRateLimit(db, circleId, LIMITS.extractionPerCirclePerDay);

  const members = (await listMembers(db, circleId)).results;
  const rounds = (await listRounds(db, circleId)).results.map((r) => ({ idx: r.idx, dueDate: r.due_date }));
  const transfers = await extractTransfers(env, evidence.text_content ?? '', members, rounds);

  const createdAt = new Date().toISOString();
  const statements = transfers.map((t) =>
    db
      .prepare(
        `INSERT INTO proposals (id, circle_id, evidence_id, raw_member_name, amount_kobo, paid_at, bank, reference,
          transfer_status, confidence, source_quote, matched_member_id, matched_round_id, match_kind, anomaly_json, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, 'unassigned', '[]', 'proposed', ?)`,
      )
      .bind(
        ulid(),
        circleId,
        evidenceId,
        t.memberNameRaw,
        t.amountKobo,
        t.paidAt,
        t.bank,
        t.reference,
        t.transferStatus,
        t.confidence,
        t.sourceQuote,
        createdAt,
      ),
  );
  if (statements.length) await db.batch(statements);
  return { proposals: transfers.length };
}
