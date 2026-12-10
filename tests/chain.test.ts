import { describe, expect, it } from 'vitest';
import { GENESIS_HASH, hashInput, sha256Hex, verifyChain, type ChainEvent } from '@/worker/services/chain';
import { canonicalJson } from '@/shared/canonical';

async function makeChain(payloads: object[]): Promise<{ events: ChainEvent[]; head: string }> {
  const events: ChainEvent[] = [];
  let prev = GENESIS_HASH;
  for (let i = 0; i < payloads.length; i++) {
    const type = 'contribution';
    const payloadJson = canonicalJson(payloads[i]);
    const hash = await sha256Hex(hashInput(prev, type, payloadJson));
    events.push({ seq: i + 1, type, payload_json: payloadJson, prev_hash: prev, hash });
    prev = hash;
  }
  return { events, head: prev };
}

describe('chain', () => {
  it('accepts a valid chain', async () => {
    const { events, head } = await makeChain([{ amountKobo: 100 }, { amountKobo: 200 }, { amountKobo: 300 }]);
    expect(await verifyChain(events, head)).toEqual({ valid: true, brokenAt: null });
  });

  it('detects a tampered payload', async () => {
    const { events, head } = await makeChain([{ amountKobo: 100 }, { amountKobo: 200 }, { amountKobo: 300 }]);
    const tampered = events.map((e) => (e.seq === 2 ? { ...e, payload_json: canonicalJson({ amountKobo: 900 }) } : e));
    const result = await verifyChain(tampered, head);
    expect(result.valid).toBe(false);
    expect(result.brokenAt).toBe(2);
  });

  it('detects reordered events', async () => {
    const { events, head } = await makeChain([{ amountKobo: 100 }, { amountKobo: 200 }, { amountKobo: 300 }]);
    const reordered = [events[1]!, events[0]!, events[2]!];
    const result = await verifyChain(reordered, head);
    expect(result.valid).toBe(false);
  });

  it('detects a missing event', async () => {
    const { events, head } = await makeChain([{ amountKobo: 100 }, { amountKobo: 200 }, { amountKobo: 300 }]);
    const result = await verifyChain([events[0]!, events[2]!], head);
    expect(result.valid).toBe(false);
    expect(result.brokenAt).toBe(3);
  });

  it('detects a head mismatch', async () => {
    const { events } = await makeChain([{ amountKobo: 100 }]);
    const result = await verifyChain(events, 'f'.repeat(64));
    expect(result.valid).toBe(false);
  });
});
