import { describe, expect, it } from 'vitest';
import { matchTransfer, type MatchMember, type MatchRound } from '@/worker/services/matching';

const members: MatchMember[] = [
  { id: 'M1', name: 'Amina Bello' },
  { id: 'M2', name: 'Tunde Adeyemi', aliases: ['Baba Tunde'] },
  { id: 'M3', name: 'Musa Ibrahim' },
];
const rounds: MatchRound[] = [
  { id: 'R1', idx: 1, dueDate: '2026-10-06', beneficiaryMemberId: 'M1' },
  { id: 'R2', idx: 2, dueDate: '2026-11-06', beneficiaryMemberId: 'M2' },
];
const base = {
  rawMemberName: 'Tunde Adeyemi',
  amountKobo: 2_000_000,
  paidAt: '2026-10-05T09:00:00.000Z',
  reference: null,
  transferStatus: 'successful' as const,
  evidenceSha256: null,
};

describe('matching', () => {
  it('matches an exact name, amount and round window', () => {
    const r = matchTransfer(base, members, rounds, [], 2_000_000);
    expect(r.memberId).toBe('M2');
    expect(r.roundId).toBe('R1');
    expect(r.matchKind).toBe('exact');
    expect(r.anomalies).toEqual([]);
  });

  it('matches an alias', () => {
    const r = matchTransfer({ ...base, rawMemberName: 'Baba Tunde' }, members, rounds, [], 2_000_000);
    expect(r.memberId).toBe('M2');
  });

  it('tolerates a typo', () => {
    const r = matchTransfer({ ...base, rawMemberName: 'Tunde Adeyem' }, members, rounds, [], 2_000_000);
    expect(r.memberId).toBe('M2');
  });

  it('leaves the round empty when the date is far from any round', () => {
    const r = matchTransfer({ ...base, paidAt: '2026-12-20T09:00:00.000Z' }, members, rounds, [], 2_000_000);
    expect(r.memberId).toBe('M2');
    expect(r.roundId).toBeNull();
    expect(r.anomalies).toContain('no_round');
  });

  it('flags a partial payment', () => {
    const r = matchTransfer({ ...base, amountKobo: 1_000_000 }, members, rounds, [], 2_000_000);
    expect(r.matchKind).toBe('partial');
    expect(r.anomalies).toContain('partial_payment');
  });

  it('flags a duplicate reference', () => {
    const r = matchTransfer(
      { ...base, reference: 'GTB-123' },
      members,
      rounds,
      [{ reference: 'gtb-123', memberId: 'M2', roundId: 'R1' }],
      2_000_000,
    );
    expect(r.matchKind).toBe('duplicate');
  });

  it('never treats a failed receipt as a clean match', () => {
    const r = matchTransfer({ ...base, transferStatus: 'failed' }, members, rounds, [], 2_000_000);
    expect(r.anomalies).toContain('failed_status');
  });

  it('flags an overpayment', () => {
    const r = matchTransfer({ ...base, amountKobo: 2_500_000 }, members, rounds, [], 2_000_000);
    expect(r.anomalies).toContain('amount_over');
  });

  it('returns unassigned when no member is close', () => {
    const r = matchTransfer({ ...base, rawMemberName: 'Chinedu Obi' }, members, rounds, [], 2_000_000);
    expect(r.memberId).toBeNull();
    expect(r.matchKind).toBe('unassigned');
    expect(r.anomalies).toContain('no_member');
  });
});
