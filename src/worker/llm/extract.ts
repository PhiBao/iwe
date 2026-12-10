import { LIMITS } from '@/shared/constants';
import { parseFlexibleDate } from '@/shared/dates';
import { ulid } from '@/shared/ids';
import { extractionResultSchema } from '@/shared/schemas';
import type { ExtractedTransfer } from '@/shared/types';
import { getCircle, getEvidence, listEvents, listMembers, listRounds } from '../db/queries';
import type { Env } from '../env';
import { AppError } from '../middleware/errors';
import { enforceRateLimit } from '../middleware/rate-limit';
import { matchTransfer, type AcceptedRef } from '../services/matching';
import { redactPII } from '../services/redact';
import { callLLM, type LlmMessage } from './client';
import { buildExtractionUser, EXTRACTION_SYSTEM, VISION_USER_TEXT } from './prompts';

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

async function callAndParse(env: Env, model: string, messages: LlmMessage[]): Promise<ExtractedTransfer[]> {
  const first = await callLLM(env, { model, messages });
  const parsed = parseExtraction(first);
  if (parsed.ok) return parsed.transfers;

  const repaired = await callLLM(env, {
    model,
    messages: [
      ...messages,
      { role: 'assistant', content: first },
      { role: 'user', content: `That JSON was invalid: ${parsed.error}. Return the corrected JSON object only.` },
    ],
  });
  const second = parseExtraction(repaired);
  if (!second.ok) throw new AppError(502, 'llm_invalid', 'The reader returned unusable data. Add the evidence manually.');
  return second.transfers;
}

export async function extractChunk(
  env: Env,
  evidenceText: string,
  members: Array<{ name: string }>,
  rounds: Array<{ idx: number; dueDate: string }>,
): Promise<ExtractedTransfer[]> {
  const model = env.LLM_TEXT_MODEL ?? 'deepseek/deepseek-v4-flash';
  return callAndParse(env, model, [
    { role: 'system', content: EXTRACTION_SYSTEM },
    { role: 'user', content: buildExtractionUser({ evidenceText, members, rounds }) },
  ]);
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export async function extractTransfersFromImage(
  env: Env,
  bytes: Uint8Array,
  mime: string,
  members: Array<{ name: string }>,
  rounds: Array<{ idx: number; dueDate: string }>,
): Promise<ExtractedTransfer[]> {
  const model = env.LLM_VISION_MODEL ?? 'google/gemini-4-carbon';
  return callAndParse(env, model, [
    { role: 'system', content: EXTRACTION_SYSTEM },
    {
      role: 'user',
      content: [
        { type: 'text', text: `${VISION_USER_TEXT}\nCircle members: ${members.map((m) => m.name).join(', ')}\nRounds: ${rounds.map((r) => `round ${r.idx} due ${r.dueDate}`).join('; ')}` },
        { type: 'image_url', image_url: { url: `data:${mime};base64,${toBase64(bytes)}` } },
      ],
    },
  ]);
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

async function persistProposals(
  db: D1Database,
  circleId: string,
  evidenceId: string,
  evidenceSha256: string,
  transfers: ExtractedTransfer[],
): Promise<number> {
  const circle = await getCircle(db, circleId);
  const members = (await listMembers(db, circleId)).results.map((m) => ({
    id: m.id,
    name: m.name,
    aliases: JSON.parse(m.aliases_json) as string[],
  }));
  const rounds = (await listRounds(db, circleId)).results.map((r) => ({
    id: r.id,
    idx: r.idx,
    dueDate: r.due_date,
    beneficiaryMemberId: r.beneficiary_member_id,
  }));
  const events = (await listEvents(db, circleId)).results.filter((e) => e.type === 'contribution');
  const acceptedProposals = (
    await db
      .prepare("SELECT reference, matched_member_id, matched_round_id FROM proposals WHERE circle_id = ? AND status = 'accepted'")
      .bind(circleId)
      .all<{ reference: string | null; matched_member_id: string | null; matched_round_id: string | null }>()
  ).results;
  const accepted: AcceptedRef[] = [
    ...events.map((e) => {
      const p = JSON.parse(e.payload_json) as { memberId?: string; roundId?: string; evidenceSha256?: string };
      return { memberId: p.memberId, roundId: p.roundId, evidenceSha256: p.evidenceSha256 };
    }),
    ...acceptedProposals.map((p) => ({ reference: p.reference, memberId: p.matched_member_id, roundId: p.matched_round_id })),
  ];

  const createdAt = new Date().toISOString();
  const statements = transfers.map((t) => {
    const match = matchTransfer(
      {
        rawMemberName: t.memberNameRaw,
        amountKobo: t.amountKobo,
        paidAt: t.paidAt,
        reference: t.reference,
        transferStatus: t.transferStatus,
        evidenceSha256,
      },
      members,
      rounds,
      accepted,
      circle?.contribution_kobo ?? 0,
    );
    return db
      .prepare(
        `INSERT INTO proposals (id, circle_id, evidence_id, raw_member_name, amount_kobo, paid_at, bank, reference,
          transfer_status, confidence, source_quote, matched_member_id, matched_round_id, match_kind, anomaly_json, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'proposed', ?)`,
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
        match.memberId,
        match.roundId,
        match.matchKind,
        JSON.stringify(match.anomalies),
        createdAt,
      );
  });
  if (statements.length) await db.batch(statements);
  return transfers.length;
}

/** One endpoint for both kinds: text is parsed, images are read by the vision model. */
export async function extractFromEvidence(
  env: Env,
  db: D1Database,
  circleId: string,
  evidenceId: string,
): Promise<{ proposals: number }> {
  const evidence = await getEvidence(db, evidenceId);
  if (!evidence || evidence.circle_id !== circleId) throw new AppError(404, 'not_found', 'Evidence not found');

  const members = (await listMembers(db, circleId)).results;
  const rounds = (await listRounds(db, circleId)).results.map((r) => ({ idx: r.idx, dueDate: r.due_date }));

  if (evidence.kind === 'text') {
    await enforceRateLimit(db, circleId, LIMITS.extractionPerCirclePerDay);
    const transfers = await extractTransfers(env, evidence.text_content ?? '', members, rounds);
    return { proposals: await persistProposals(db, circleId, evidenceId, evidence.sha256, transfers) };
  }

  await enforceRateLimit(db, circleId, LIMITS.visionPerCirclePerDay);
  if (!evidence.r2_key) throw new AppError(404, 'not_found', 'Receipt file missing');
  const object = await env.EVIDENCE.get(evidence.r2_key);
  if (!object) throw new AppError(404, 'not_found', 'Receipt file missing');
  const bytes = new Uint8Array(await object.arrayBuffer());
  const transfers = await extractTransfersFromImage(env, bytes, evidence.mime ?? 'image/png', members, rounds);
  return { proposals: await persistProposals(db, circleId, evidenceId, evidence.sha256, transfers) };
}
