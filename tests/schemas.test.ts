import { describe, expect, it } from 'vitest';
import {
  createCircleSchema,
  extractionResultSchema,
  manualEventSchema,
  proposalPatchSchema,
} from '@/shared/schemas';

const circle = {
  name: 'Ilorin Market Ajo',
  contributionKobo: 2_000_000,
  frequency: 'monthly',
  rotationMode: 'fixed',
  members: [{ name: 'Amina Bello' }, { name: 'Tunde Adeyemi' }],
};

describe('schemas', () => {
  it('accepts a valid circle', () => {
    expect(createCircleSchema.safeParse(circle).success).toBe(true);
  });

  it('rejects fewer than two members', () => {
    expect(createCircleSchema.safeParse({ ...circle, members: [{ name: 'Solo' }] }).success).toBe(false);
  });

  it('rejects a non-positive contribution', () => {
    expect(createCircleSchema.safeParse({ ...circle, contributionKobo: 0 }).success).toBe(false);
    expect(createCircleSchema.safeParse({ ...circle, contributionKobo: -5 }).success).toBe(false);
  });

  it('rejects an unknown frequency', () => {
    expect(createCircleSchema.safeParse({ ...circle, frequency: 'daily' }).success).toBe(false);
  });

  it('validates proposal patches', () => {
    expect(proposalPatchSchema.safeParse({ action: 'accept' }).success).toBe(true);
    expect(proposalPatchSchema.safeParse({ action: 'delete' }).success).toBe(false);
  });

  it('validates manual events', () => {
    expect(manualEventSchema.safeParse({ type: 'adjustment', note: 'bank fee' }).success).toBe(true);
    expect(manualEventSchema.safeParse({ type: 'contribution', amountKobo: 100 }).success).toBe(true);
    expect(manualEventSchema.safeParse({ type: 'withdraw' }).success).toBe(false);
  });

  it('rejects out-of-schema extraction values', () => {
    const bad = { transfers: [{ member_name_raw: 'A', amount_kobo: 1, paid_at: null, bank: null, reference: null, transfer_status: 'maybe', direction: 'incoming', confidence: 2, source_quote: '' }] };
    expect(extractionResultSchema.safeParse(bad).success).toBe(false);
  });
});
