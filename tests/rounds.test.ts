import { describe, expect, it } from 'vitest';
import { deriveRoundProgress, generateRounds, seededShuffle } from '@/worker/services/rounds';
import type { EventPayload } from '@/shared/types';

const sixMembers = Array.from({ length: 6 }, (_, i) => ({ id: `M${i + 1}`, payoutPosition: i + 1 }));

describe('rounds', () => {
  it('generates monthly rounds with month-end clamping', () => {
    const rounds = generateRounds({ startDate: '2026-01-31', frequency: 'monthly', members: sixMembers, mode: 'fixed' });
    expect(rounds.map((r) => r.dueDate)).toEqual([
      '2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30', '2026-05-31', '2026-06-30',
    ]);
    expect(rounds[0]!.beneficiaryMemberId).toBe('M1');
    expect(rounds[5]!.beneficiaryMemberId).toBe('M6');
    expect(rounds.map((r) => r.idx)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('generates weekly rounds', () => {
    const rounds = generateRounds({ startDate: '2026-12-07', frequency: 'weekly', members: sixMembers.slice(0, 3), mode: 'fixed' });
    expect(rounds.map((r) => r.dueDate)).toEqual(['2026-12-07', '2026-12-14', '2026-12-21']);
  });

  it('draws a deterministic shuffle from a seed', () => {
    const a = seededShuffle([1, 2, 3, 4, 5, 6], 'seed-abc');
    const b = seededShuffle([1, 2, 3, 4, 5, 6], 'seed-abc');
    const c = seededShuffle([1, 2, 3, 4, 5, 6], 'seed-xyz');
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
    expect([...a].sort()).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('uses the draw order for beneficiaries', () => {
    const fixed = generateRounds({ startDate: '2026-01-01', frequency: 'monthly', members: sixMembers, mode: 'fixed' });
    const drawn = generateRounds({ startDate: '2026-01-01', frequency: 'monthly', members: sixMembers, mode: 'draw', seed: 'abc' });
    expect(drawn.map((r) => r.beneficiaryMemberId)).not.toEqual(fixed.map((r) => r.beneficiaryMemberId));
    expect(drawn.map((r) => r.beneficiaryMemberId).sort()).toEqual(sixMembers.map((m) => m.id).sort());
  });

  it('derives round progress from confirmed and disputed contributions', () => {
    const members = [{ id: 'M1' }, { id: 'M2' }, { id: 'M3' }];
    const rounds = [{ id: 'R1', beneficiaryMemberId: 'M1' }];
    const events: Array<{ id: string; type: string; payload: EventPayload }> = [
      { id: 'E1', type: 'contribution', payload: { memberId: 'M2', roundId: 'R1', amountKobo: 1000, paidAt: '', evidenceSha256: '' } },
      { id: 'E2', type: 'contribution', payload: { memberId: 'M3', roundId: 'R1', amountKobo: 1000, paidAt: '', evidenceSha256: '' } },
      { id: 'E3', type: 'contribution', payload: { memberId: 'M1', roundId: 'R1', amountKobo: 1000, paidAt: '', evidenceSha256: '' } },
      { id: 'E4', type: 'confirm', payload: { refEventId: 'E1', memberId: 'M1' } },
      { id: 'E5', type: 'confirm', payload: { refEventId: 'E2', memberId: 'M1' } },
    ];
    const progress = deriveRoundProgress(events, members, rounds, 1000)[0]!;
    expect(progress.paidMemberIds.sort()).toEqual(['M2', 'M3']);
    expect(progress.pendingMemberIds).toEqual(['M1']);
    expect(progress.confirmedKobo).toBe(2000);
    expect(progress.potKobo).toBe(3000);
    expect(progress.settled).toBe(false);

    const withDispute = [...events, { id: 'E6', type: 'dispute', payload: { refEventId: 'E2', memberId: 'M1', note: 'not received' } }];
    const p2 = deriveRoundProgress(withDispute, members, rounds, 1000)[0]!;
    expect(p2.paidMemberIds).toEqual(['M2']);
  });
});
