import type { ContributionPayload, EventPayload, PayoutPayload, Session } from '@/shared/types';
import { getCircle, getEvent, getMember, getRound } from '../db/queries';
import { AppError } from '../middleware/errors';
import { appendEvent, type AppendedEvent } from './chain';

export type Decision = 'confirm' | 'dispute';

/** Who is allowed to confirm or dispute an event: the round beneficiary for contributions, the collector for payouts. */
export function decisionActor(
  eventType: string,
  payload: EventPayload,
  roundBeneficiaryId: string | null,
): string | null {
  if (eventType === 'contribution') return roundBeneficiaryId;
  if (eventType === 'payout') return (payload as PayoutPayload).memberId ?? null;
  return null;
}

export function canDecide(session: Session, actorMemberId: string | null): boolean {
  if (session.role === 'admin') return true;
  return Boolean(actorMemberId) && session.memberId === actorMemberId;
}

export async function confirmOrDispute(
  db: D1Database,
  session: Session,
  eventId: string,
  decision: Decision,
  note?: string,
): Promise<AppendedEvent> {
  const event = await getEvent(db, eventId);
  if (!event || event.circle_id !== session.circleId) throw new AppError(404, 'not_found', 'Entry not found');
  if (event.type !== 'contribution' && event.type !== 'payout') {
    throw new AppError(400, 'not_payable', 'Only payments can be confirmed or disputed');
  }
  const payload = JSON.parse(event.payload_json) as EventPayload;
  const roundId = (payload as ContributionPayload | PayoutPayload).roundId;
  const round = roundId ? await getRound(db, roundId) : undefined;
  const actor = decisionActor(event.type, payload, round?.beneficiary_member_id ?? null);
  if (event.type === 'contribution' && (payload as ContributionPayload).memberId === session.memberId) {
    throw new AppError(403, 'self_confirm', 'You cannot confirm your own payment');
  }
  if (!canDecide(session, actor)) {
    throw new AppError(403, 'forbidden', 'Only the person receiving this money can confirm it');
  }

  const existing = await db
    .prepare(
      "SELECT id FROM events WHERE circle_id = ? AND type IN ('confirm', 'dispute') AND json_extract(payload_json, '$.refEventId') = ?",
    )
    .bind(session.circleId, eventId)
    .first();
  if (existing) throw new AppError(409, 'already_decided', 'This entry was already confirmed or disputed');

  const deciderId = session.memberId ?? actor;
  if (!deciderId) throw new AppError(400, 'no_decider', 'No member to attribute this decision to');

  return appendEvent(db, session.circleId, decision, { refEventId: eventId, memberId: deciderId, ...(note ? { note } : {}) });
}

export interface MemberPage {
  circle: { id: string; name: string; contributionKobo: number; chainHead: string; chainLength: number };
  member: { id: string; name: string; payoutPosition: number };
  rounds: Array<{ id: string; idx: number; dueDate: string; beneficiaryMemberId: string }>;
  waiting: Array<{ eventId: string; amountKobo: number; paidAt: string | null; payerName: string; roundIdx: number; evidenceSha256: string | null; evidenceId: string | null }>;
  myContributions: Array<{ eventId: string; amountKobo: number; roundIdx: number; status: 'pending' | 'confirmed' | 'disputed'; hash: string }>;
  myTurn: { roundId: string; idx: number; dueDate: string; potKobo: number; collectedKobo: number } | null;
}

export async function getMemberPage(db: D1Database, circleId: string, memberId: string): Promise<MemberPage> {
  const circle = await getCircle(db, circleId);
  const member = await getMember(db, memberId);
  if (!circle || !member || member.circle_id !== circleId) throw new AppError(404, 'not_found', 'Member not found');
  const members = (await db.prepare('SELECT id, name FROM members WHERE circle_id = ?').bind(circleId).all<{ id: string; name: string }>()).results;
  const rounds = (
    await db
      .prepare('SELECT id, idx, due_date, beneficiary_member_id, expected_members FROM rounds WHERE circle_id = ? ORDER BY idx')
      .bind(circleId)
      .all<{ id: string; idx: number; due_date: string; beneficiary_member_id: string; expected_members: number }>()
  ).results;
  const events = (await db.prepare('SELECT * FROM events WHERE circle_id = ? ORDER BY seq').bind(circleId).all<{ id: string; type: string; payload_json: string; hash: string }>()).results;

  const decisions = new Map<string, string>();
  for (const e of events) {
    if (e.type === 'confirm' || e.type === 'dispute') {
      const p = JSON.parse(e.payload_json) as { refEventId: string };
      decisions.set(p.refEventId, e.type);
    }
  }
  const roundById = new Map(rounds.map((r) => [r.id, r]));
  const nameById = new Map(members.map((m) => [m.id, m.name]));
  const evidenceBySha = new Map(
    (await db.prepare('SELECT id, sha256 FROM evidence WHERE circle_id = ?').bind(circleId).all<{ id: string; sha256: string }>()).results.map(
      (e) => [e.sha256, e.id],
    ),
  );

  const paidByRound = new Map<string, Set<string>>();
  for (const e of events) {
    if (e.type !== 'contribution' || decisions.get(e.id) !== 'confirm') continue;
    const p = JSON.parse(e.payload_json) as ContributionPayload;
    const set = paidByRound.get(p.roundId) ?? new Set<string>();
    set.add(p.memberId);
    paidByRound.set(p.roundId, set);
  }

  const waiting: MemberPage['waiting'] = [];
  const myContributions: MemberPage['myContributions'] = [];
  for (const e of events) {
    if (e.type !== 'contribution') continue;
    const p = JSON.parse(e.payload_json) as ContributionPayload;
    const round = roundById.get(p.roundId);
    const decision = decisions.get(e.id);
    if (round?.beneficiary_member_id === memberId && !decision && p.memberId !== memberId) {
      waiting.push({
        eventId: e.id,
        amountKobo: p.amountKobo,
        paidAt: p.paidAt,
        payerName: nameById.get(p.memberId) ?? 'A member',
        roundIdx: round.idx,
        evidenceSha256: p.evidenceSha256 || null,
        evidenceId: p.evidenceSha256 ? evidenceBySha.get(p.evidenceSha256) ?? null : null,
      });
    }
    if (p.memberId === memberId) {
      myContributions.push({
        eventId: e.id,
        amountKobo: p.amountKobo,
        roundIdx: round?.idx ?? 0,
        status: decision === 'confirm' ? 'confirmed' : decision === 'dispute' ? 'disputed' : 'pending',
        hash: e.hash,
      });
    }
  }

  const payoutsByRound = new Map<string, number>();
  for (const e of events) {
    if (e.type !== 'payout') continue;
    const p = JSON.parse(e.payload_json) as PayoutPayload;
    payoutsByRound.set(p.roundId, (payoutsByRound.get(p.roundId) ?? 0) + p.amountKobo);
  }
  // The next round this member collects that is not paid out and not fully settled yet.
  const roundsWithPayout = new Set(payoutsByRound.keys());
  const turnRound =
    rounds.find(
      (r) =>
        r.beneficiary_member_id === memberId &&
        !roundsWithPayout.has(r.id) &&
        (paidByRound.get(r.id)?.size ?? 0) < (r.expected_members || members.length),
    ) ?? null;
  return {
    circle: { id: circle.id, name: circle.name, contributionKobo: circle.contribution_kobo, chainHead: circle.chain_head, chainLength: circle.chain_length },
    member: { id: member.id, name: member.name, payoutPosition: member.payout_position },
    rounds: rounds.map((r) => ({ id: r.id, idx: r.idx, dueDate: r.due_date, beneficiaryMemberId: r.beneficiary_member_id })),
    waiting,
    myContributions,
    myTurn: turnRound
      ? {
          roundId: turnRound.id,
          idx: turnRound.idx,
          dueDate: turnRound.due_date,
          potKobo: circle.contribution_kobo * members.length,
          collectedKobo: payoutsByRound.get(turnRound.id) ?? 0,
        }
      : null,
  };
}
