import { getCircle, listEvents, listMembers, listRounds } from '../db/queries';
import type { EventPayload } from '@/shared/types';
import { AppError } from '../middleware/errors';
import { verifyChain } from './chain';
import { deriveRoundProgress } from './rounds';

export interface LedgerEntry {
  id: string;
  seq: number;
  type: string;
  hash: string;
  createdAt: string;
  memberId: string | null;
  memberName: string | null;
  roundId: string | null;
  roundIdx: number | null;
  amountKobo: number | null;
  paidAt: string | null;
  status: 'pending' | 'confirmed' | 'disputed' | 'recorded';
  evidenceSha256: string | null;
  note: string | null;
  decidedByMemberName: string | null;
  decidedAt: string | null;
}

export async function getLedgerPage(db: D1Database, circleId: string) {
  const circle = await getCircle(db, circleId);
  if (!circle) throw new AppError(404, 'not_found', 'Book not found');
  const members = (await listMembers(db, circleId)).results;
  const rounds = (await listRounds(db, circleId)).results;
  const rows = (await listEvents(db, circleId)).results;
  const chain = await verifyChain(rows, circle.chain_head);

  const parsed = rows.map((e) => ({
    id: e.id,
    seq: e.seq,
    type: e.type,
    payload: JSON.parse(e.payload_json) as EventPayload,
    hash: e.hash,
    createdAt: e.created_at,
  }));

  const decisions = new Map<string, { type: string; note?: string; memberId: string; createdAt: string }>();
  for (const e of parsed) {
    if (e.type === 'confirm' || e.type === 'dispute') {
      const p = e.payload as { refEventId: string; memberId: string; note?: string };
      decisions.set(p.refEventId, { type: e.type, note: p.note, memberId: p.memberId, createdAt: e.createdAt });
    }
  }
  const memberName = new Map(members.map((m) => [m.id, m.name]));
  const roundIdx = new Map(rounds.map((r) => [r.id, r.idx]));

  const entries: LedgerEntry[] = [];
  for (const e of parsed) {
    if (e.type === 'confirm' || e.type === 'dispute') continue;
    const p = e.payload as {
      memberId?: string;
      roundId?: string;
      amountKobo?: number;
      paidAt?: string;
      evidenceSha256?: string;
      note?: string;
    };
    const decision = decisions.get(e.id);
    entries.push({
      id: e.id,
      seq: e.seq,
      type: e.type,
      hash: e.hash,
      createdAt: e.createdAt,
      memberId: p.memberId ?? null,
      memberName: p.memberId ? memberName.get(p.memberId) ?? null : null,
      roundId: p.roundId ?? null,
      roundIdx: p.roundId ? roundIdx.get(p.roundId) ?? null : null,
      amountKobo: p.amountKobo ?? null,
      paidAt: p.paidAt ?? null,
      status: decision ? (decision.type === 'confirm' ? 'confirmed' : 'disputed') : e.type === 'contribution' || e.type === 'payout' ? 'pending' : 'recorded',
      evidenceSha256: p.evidenceSha256 || null,
      note: decision?.note ?? p.note ?? null,
      decidedByMemberName: decision ? memberName.get(decision.memberId) ?? null : null,
      decidedAt: decision?.createdAt ?? null,
    });
  }

  const progress = deriveRoundProgress(
    parsed,
    members,
    rounds.map((r) => ({ id: r.id, beneficiaryMemberId: r.beneficiary_member_id, expectedMembers: r.expected_members })),
    circle.contribution_kobo,
  );
  const payoutsByRound = new Map<string, number>();
  for (const e of parsed) {
    if (e.type !== 'payout') continue;
    const p = e.payload as { roundId?: string; amountKobo?: number };
    if (p.roundId) payoutsByRound.set(p.roundId, (payoutsByRound.get(p.roundId) ?? 0) + (p.amountKobo ?? 0));
  }
  return {
    circle: {
      id: circle.id,
      name: circle.name,
      contributionKobo: circle.contribution_kobo,
      frequency: circle.frequency,
      startDate: circle.start_date,
      chainHead: circle.chain_head,
      chainLength: circle.chain_length,
      isDemo: Boolean(circle.is_demo),
    },
    members: members.map((m) => ({ id: m.id, name: m.name, payoutPosition: m.payout_position, joinedAt: m.joined_at })),
    rounds: rounds.map((r, i) => ({
      id: r.id,
      idx: r.idx,
      dueDate: r.due_date,
      beneficiaryMemberId: r.beneficiary_member_id,
      beneficiaryName: memberName.get(r.beneficiary_member_id) ?? 'Member',
      potKobo: progress[i]?.potKobo ?? 0,
      confirmedKobo: progress[i]?.confirmedKobo ?? 0,
      paidMemberIds: progress[i]?.paidMemberIds ?? [],
      pendingMemberIds: progress[i]?.pendingMemberIds ?? [],
      settled: progress[i]?.settled ?? false,
      collectedKobo: payoutsByRound.get(r.id) ?? 0,
    })),
    entries,
    chain: { head: circle.chain_head, length: circle.chain_length, valid: chain.valid, brokenAt: chain.brokenAt },
  };
}
