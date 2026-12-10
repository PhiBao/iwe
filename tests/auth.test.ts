import { describe, expect, it } from 'vitest';
import { readSession, signSession } from '@/worker/middleware/session';
import { newToken, timingSafeEqual, tokenHash } from '@/worker/services/tokens';

const SECRET = 'test-secret';
const session = { role: 'admin' as const, circleId: 'C1', exp: Math.floor(Date.now() / 1000) + 3600 };

describe('sessions', () => {
  it('round-trips a signed session', async () => {
    const raw = await signSession(SECRET, session);
    expect(await readSession(SECRET, raw)).toEqual(session);
  });

  it('rejects a tampered payload', async () => {
    const raw = await signSession(SECRET, session);
    const tampered = raw.replace('C1', 'C2');
    expect(await readSession(SECRET, tampered)).toBeNull();
  });

  it('rejects a wrong secret', async () => {
    const raw = await signSession(SECRET, session);
    expect(await readSession('other', raw)).toBeNull();
  });

  it('rejects an expired session', async () => {
    const raw = await signSession(SECRET, { ...session, exp: Math.floor(Date.now() / 1000) - 10 });
    expect(await readSession(SECRET, raw)).toBeNull();
  });

  it('rejects malformed values', async () => {
    expect(await readSession(SECRET, undefined)).toBeNull();
    expect(await readSession(SECRET, 'a.b')).toBeNull();
  });
});

describe('tokens', () => {
  it('generates url-safe tokens and stores only hashes', async () => {
    const t = newToken();
    expect(t).toMatch(/^[A-Za-z0-9_-]{40,}$/);
    const h = await tokenHash(t);
    expect(h).toMatch(/^[0-9a-f]{64}$/);
    expect(h).not.toContain(t);
  });

  it('compares in constant time semantics', () => {
    expect(timingSafeEqual('abc', 'abc')).toBe(true);
    expect(timingSafeEqual('abc', 'abd')).toBe(false);
    expect(timingSafeEqual('abc', 'abcd')).toBe(false);
  });
});
