import { getCookie, setCookie } from 'hono/cookie';
import type { Context } from 'hono';
import type { Session } from '@/shared/types';
import { LIMITS } from '@/shared/constants';
import { timingSafeEqual } from '../services/tokens';

export const SESSION_COOKIE = 'iwe_session';

async function hmacHex(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
  ]);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function payloadOf(s: Session): string {
  return `${s.circleId}.${s.role}.${s.memberId ?? '-'}.${s.exp}`;
}

export async function signSession(secret: string, s: Session): Promise<string> {
  const payload = payloadOf(s);
  return `${payload}.${await hmacHex(secret, payload)}`;
}

export async function readSession(secret: string, raw: string | undefined): Promise<Session | null> {
  if (!raw) return null;
  const parts = raw.split('.');
  if (parts.length !== 5) return null;
  const [circleId, role, memberId, expStr, sig] = parts as [string, string, string, string, string];
  if (role !== 'admin' && role !== 'member') return null;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp * 1000 < Date.now()) return null;
  const expected = await hmacHex(secret, `${circleId}.${role}.${memberId}.${exp}`);
  if (!timingSafeEqual(expected, sig)) return null;
  return { circleId, role, memberId: memberId === '-' ? undefined : memberId, exp };
}

export function newSession(role: 'admin' | 'member', circleId: string, memberId?: string): Session {
  return { role, circleId, memberId, exp: Math.floor(Date.now() / 1000) + LIMITS.sessionDays * 86400 };
}

export async function setSessionCookie(c: Context, secret: string, session: Session): Promise<void> {
  const secure = new URL(c.req.url).protocol === 'https:';
  setCookie(c, SESSION_COOKIE, await signSession(secret, session), {
    httpOnly: true,
    sameSite: 'Lax',
    secure,
    path: '/',
    maxAge: LIMITS.sessionDays * 86400,
  });
}

export async function getSession(c: Context, secret: string): Promise<Session | null> {
  return readSession(secret, getCookie(c, SESSION_COOKIE));
}
