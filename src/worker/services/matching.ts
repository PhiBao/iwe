import { nameSimilarity } from '@/shared/names';
import type { MatchKind, TransferStatus } from '@/shared/types';

export interface MatchMember {
  id: string;
  name: string;
  aliases?: string[];
}
export interface MatchRound {
  id: string;
  idx: number;
  dueDate: string;
  beneficiaryMemberId: string;
}
export interface AcceptedRef {
  memberId?: string | null;
  roundId?: string | null;
  reference?: string | null;
  evidenceSha256?: string | null;
}
export interface MatchInput {
  rawMemberName: string | null;
  amountKobo: number | null;
  paidAt: string | null;
  reference: string | null;
  transferStatus: TransferStatus;
  evidenceSha256?: string | null;
}
export interface MatchResult {
  memberId: string | null;
  roundId: string | null;
  matchKind: MatchKind;
  anomalies: string[];
  confidence: number;
}

const NAME_THRESHOLD = 0.62;
const ROUND_WINDOW_DAYS = 10;

function dayNumber(iso: string): number {
  const d = new Date(iso);
  return Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) / 86_400_000);
}

export function bestMemberMatch(rawName: string | null, members: MatchMember[]): { member: MatchMember; score: number } | null {
  if (!rawName) return null;
  let best: { member: MatchMember; score: number } | null = null;
  for (const member of members) {
    const score = Math.max(
      nameSimilarity(rawName, member.name),
      ...(member.aliases ?? []).map((a) => nameSimilarity(rawName, a)),
    );
    if (!best || score > best.score) best = { member, score };
  }
  return best && best.score >= NAME_THRESHOLD ? best : null;
}

export function matchTransfer(
  input: MatchInput,
  members: MatchMember[],
  rounds: MatchRound[],
  accepted: AcceptedRef[],
  expectedKobo: number,
): MatchResult {
  const anomalies: string[] = [];

  if (input.transferStatus === 'failed') anomalies.push('failed_status');
  if (input.transferStatus === 'pending') anomalies.push('pending_status');
  if (input.amountKobo === null) anomalies.push('no_amount');

  const ref = input.reference?.trim().toUpperCase() ?? null;
  const duplicate =
    (ref !== null && accepted.some((a) => a.reference?.trim().toUpperCase() === ref)) ||
    (input.evidenceSha256 != null && accepted.some((a) => a.evidenceSha256 === input.evidenceSha256));

  const member = bestMemberMatch(input.rawMemberName, members);
  const memberId = member?.member.id ?? null;

  let roundId: string | null = null;
  if (memberId && input.paidAt) {
    const paid = dayNumber(input.paidAt);
    let best: { round: MatchRound; distance: number } | null = null;
    for (const round of rounds) {
      const distance = Math.abs(dayNumber(round.dueDate) - paid);
      if (distance <= ROUND_WINDOW_DAYS && (!best || distance < best.distance)) best = { round, distance };
    }
    roundId = best?.round.id ?? null;
  }

  let matchKind: MatchKind = 'unassigned';
  if (duplicate) matchKind = 'duplicate';
  else if (memberId && roundId) matchKind = 'exact';

  if (input.amountKobo !== null && input.amountKobo < expectedKobo) {
    anomalies.push('partial_payment');
    if (matchKind === 'exact') matchKind = 'partial';
  }
  if (input.amountKobo !== null && input.amountKobo > expectedKobo) anomalies.push('amount_over');
  if (!memberId) anomalies.push('no_member');
  if (!roundId) anomalies.push('no_round');

  const nameScore = member?.score ?? 0;
  const amountScore = input.amountKobo === null ? 0 : input.amountKobo >= expectedKobo ? 1 : input.amountKobo / expectedKobo;
  const confidence = Math.round(Math.min(1, nameScore * 0.55 + amountScore * 0.3 + (roundId ? 0.15 : 0)) * 100) / 100;

  return { memberId, roundId, matchKind, anomalies, confidence };
}
