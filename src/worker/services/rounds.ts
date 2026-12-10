import { addDaysISO, addMonthsClamped } from '@/shared/dates';
import type { EventPayload, Member, Round } from '@/shared/types';

export interface RoundPlan {
  idx: number;
  dueDate: string;
  beneficiaryMemberId: string;
}

export function seedFromString(s: string): number {
  let h = 2166136261;
  for (const ch of s) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededShuffle<T>(items: T[], seed: string): T[] {
  const rand = mulberry32(seedFromString(seed));
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}

/** Round r is due at start + (r-1) periods; the beneficiary is the member at position r (or the seeded draw order). */
export function generateRounds(input: {
  startDate: string;
  frequency: 'weekly' | 'monthly';
  members: Array<{ id: string; payoutPosition: number }>;
  mode: 'fixed' | 'draw';
  seed?: string | null;
}): RoundPlan[] {
  const ordered = [...input.members].sort((a, b) => a.payoutPosition - b.payoutPosition);
  const order = input.mode === 'draw' && input.seed ? seededShuffle(ordered, input.seed) : ordered;
  return order.map((m, i) => ({
    idx: i + 1,
    dueDate: input.frequency === 'weekly' ? addDaysISO(input.startDate, i * 7) : addMonthsClamped(input.startDate, i),
    beneficiaryMemberId: m.id,
  }));
}

export interface RoundProgress {
  roundId: string;
  paidMemberIds: string[];
  pendingMemberIds: string[];
  confirmedKobo: number;
  potKobo: number;
  settled: boolean;
}

/**
 * A contribution counts once the round's beneficiary has confirmed it.
 * Disputed contributions never count.
 */
export function deriveRoundProgress(
  events: Array<{ id: string; type: string; payload: EventPayload }>,
  members: Pick<Member, 'id'>[],
  rounds: Array<Pick<Round, 'id' | 'beneficiaryMemberId'> & { expectedMembers?: number }>,
  contributionKobo: number,
): RoundProgress[] {
  const confirmedRefs = new Set(
    events.filter((e) => e.type === 'confirm').map((e) => (e.payload as { refEventId: string }).refEventId),
  );
  const disputedRefs = new Set(
    events.filter((e) => e.type === 'dispute').map((e) => (e.payload as { refEventId: string }).refEventId),
  );
  return rounds.map((r) => {
    const expected = r.expectedMembers && r.expectedMembers > 0 ? r.expectedMembers : members.length;
    const contributions = events.filter(
      (e) => e.type === 'contribution' && (e.payload as { roundId?: string }).roundId === r.id,
    );
    const confirmed = contributions.filter((e) => confirmedRefs.has(e.id) && !disputedRefs.has(e.id));
    const paidMemberIds = [...new Set(confirmed.map((e) => (e.payload as { memberId: string }).memberId))];
    return {
      roundId: r.id,
      paidMemberIds,
      pendingMemberIds: members.map((m) => m.id).filter((id) => !paidMemberIds.includes(id)),
      confirmedKobo: confirmed.reduce((sum, e) => sum + ((e.payload as { amountKobo?: number }).amountKobo ?? 0), 0),
      potKobo: contributionKobo * expected,
      settled: paidMemberIds.length >= expected,
    };
  });
}
