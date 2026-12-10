import { describe, expect, it } from 'vitest';
import { canDecide, decisionActor } from '@/worker/services/member-view';
import { assertAcceptableStatus } from '@/worker/services/entries';
import type { ContributionPayload, PayoutPayload } from '@/shared/types';

const contribution: ContributionPayload = {
  memberId: 'M2',
  roundId: 'R1',
  amountKobo: 2_000_000,
  paidAt: '2026-10-05T09:00:00.000Z',
  evidenceSha256: 'abc',
};
const payout: PayoutPayload = {
  memberId: 'M1',
  roundId: 'R1',
  amountKobo: 6_000_000,
  paidAt: '2026-10-06T09:00:00.000Z',
};

describe('two-sided decisions', () => {
  it('attributes a contribution decision to the round beneficiary', () => {
    expect(decisionActor('contribution', contribution, 'M1')).toBe('M1');
  });

  it('attributes a payout decision to the collector', () => {
    expect(decisionActor('payout', payout, 'M1')).toBe('M1');
  });

  it('does not allow another member to decide', () => {
    const memberSession = { role: 'member' as const, circleId: 'C1', memberId: 'M2', exp: 0 };
    expect(canDecide(memberSession, 'M1')).toBe(false);
    expect(canDecide({ ...memberSession, memberId: 'M1' }, 'M1')).toBe(true);
  });

  it('allows the admin to decide', () => {
    expect(canDecide({ role: 'admin', circleId: 'C1', exp: 0 }, 'M1')).toBe(true);
  });
});

describe('receipt status gate', () => {
  it('refuses a failed receipt', () => {
    expect(() => assertAcceptableStatus('failed')).toThrowError(/FAILED/);
  });
  it('refuses a pending receipt', () => {
    expect(() => assertAcceptableStatus('pending')).toThrowError(/pending/);
  });
  it('allows a successful receipt', () => {
    expect(() => assertAcceptableStatus('successful')).not.toThrow();
  });
});
