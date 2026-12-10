import type { AdjustmentPayload, ContributionPayload, PayoutPayload, Session } from '@/shared/types';
import { getEvidence, getMember, getProposal, getRound } from '../db/queries';
import { AppError } from '../middleware/errors';
import { appendEvent, type AppendedEvent } from './chain';

export interface ProposalOverrides {
  memberId?: string;
  roundId?: string;
  amountKobo?: number;
}

export async function acceptProposal(
  db: D1Database,
  session: Session,
  proposalId: string,
  overrides: ProposalOverrides,
): Promise<AppendedEvent> {
  const proposal = await getProposal(db, proposalId);
  if (!proposal || proposal.circle_id !== session.circleId) throw new AppError(404, 'not_found', 'Proposal not found');
  if (proposal.status !== 'proposed') throw new AppError(409, 'already_reviewed', 'This proposal was already reviewed');
  if (proposal.transfer_status === 'failed') {
    throw new AppError(422, 'failed_receipt', 'This receipt says FAILED. It cannot count as paid.');
  }
  if (proposal.transfer_status === 'pending') {
    throw new AppError(422, 'pending_receipt', 'This transfer is still pending. Wait for it to complete.');
  }

  const memberId = overrides.memberId ?? proposal.matched_member_id;
  const roundId = overrides.roundId ?? proposal.matched_round_id;
  const amountKobo = overrides.amountKobo ?? proposal.amount_kobo;
  if (!memberId || !roundId || !amountKobo) {
    throw new AppError(400, 'incomplete', 'Choose a member, a round and an amount first');
  }
  const member = await getMember(db, memberId);
  if (!member || member.circle_id !== session.circleId) throw new AppError(400, 'bad_member', 'That member is not in this book');
  const round = await getRound(db, roundId);
  if (!round || round.circle_id !== session.circleId) throw new AppError(400, 'bad_round', 'That round is not in this book');
  const evidence = await getEvidence(db, proposal.evidence_id);

  const payload: ContributionPayload = {
    memberId,
    roundId,
    amountKobo,
    paidAt: proposal.paid_at ?? new Date().toISOString(),
    evidenceSha256: evidence?.sha256 ?? '',
    proposalId: proposal.id,
  };
  const event = await appendEvent(db, session.circleId, 'contribution', payload);
  await db
    .prepare("UPDATE proposals SET status = 'accepted', matched_member_id = ?, matched_round_id = ? WHERE id = ?")
    .bind(memberId, roundId, proposal.id)
    .run();
  return event;
}

export async function rejectProposal(db: D1Database, session: Session, proposalId: string): Promise<void> {
  const proposal = await getProposal(db, proposalId);
  if (!proposal || proposal.circle_id !== session.circleId) throw new AppError(404, 'not_found', 'Proposal not found');
  if (proposal.status !== 'proposed') throw new AppError(409, 'already_reviewed', 'This proposal was already reviewed');
  await db.prepare("UPDATE proposals SET status = 'rejected' WHERE id = ?").bind(proposal.id).run();
}

export interface ManualEventInput {
  type: 'contribution' | 'payout' | 'adjustment';
  memberId?: string;
  roundId?: string;
  amountKobo?: number;
  paidAt?: string;
  note?: string;
}

/** A receipt that did not complete can never become a contribution. */
export function assertAcceptableStatus(transferStatus: string): void {
  if (transferStatus === 'failed') {
    throw new AppError(422, 'failed_receipt', 'This receipt says FAILED. It cannot count as paid.');
  }
  if (transferStatus === 'pending') {
    throw new AppError(422, 'pending_receipt', 'This transfer is still pending. Wait for it to complete.');
  }
}

export async function recordManualEvent(
  db: D1Database,
  session: Session,
  circleId: string,
  input: ManualEventInput,
): Promise<AppendedEvent> {
  if (session.circleId !== circleId) throw new AppError(403, 'forbidden', 'Not your book');
  if (input.type === 'contribution') {
    if (!input.memberId || !input.roundId || !input.amountKobo) {
      throw new AppError(400, 'incomplete', 'A manual contribution needs a member, a round and an amount');
    }
    const payload: ContributionPayload = {
      memberId: input.memberId,
      roundId: input.roundId,
      amountKobo: input.amountKobo,
      paidAt: input.paidAt ?? new Date().toISOString(),
      evidenceSha256: '',
      note: input.note,
    };
    return appendEvent(db, circleId, 'contribution', payload);
  }
  if (input.type === 'payout') {
    if (!input.memberId || !input.roundId || !input.amountKobo) {
      throw new AppError(400, 'incomplete', 'A payout needs a member, a round and an amount');
    }
    const payload: PayoutPayload = {
      memberId: input.memberId,
      roundId: input.roundId,
      amountKobo: input.amountKobo,
      paidAt: input.paidAt ?? new Date().toISOString(),
      note: input.note,
    };
    return appendEvent(db, circleId, 'payout', payload);
  }
  if (!input.note) throw new AppError(400, 'incomplete', 'An adjustment needs a note');
  const payload: AdjustmentPayload = {
    memberId: input.memberId,
    roundId: input.roundId,
    amountKobo: input.amountKobo,
    note: input.note,
  };
  return appendEvent(db, circleId, 'adjustment', payload);
}
