import { canonicalJson } from '@/shared/canonical';
import { ulid } from '@/shared/ids';
import type { EventType, VerifyResult } from '@/shared/types';
import { AppError } from '../middleware/errors';

export const GENESIS_HASH = '0'.repeat(64);

export async function sha256Hex(input: string | ArrayBuffer | Uint8Array): Promise<string> {
  const bytes =
    typeof input === 'string' ? new TextEncoder().encode(input) : input instanceof Uint8Array ? input : new Uint8Array(input);
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** The exact bytes that are hashed for one chain link. */
export function hashInput(prevHash: string, type: string, payloadJson: string): string {
  return `${prevHash}\n${type}\n${payloadJson}`;
}

export interface AppendedEvent {
  id: string;
  seq: number;
  type: EventType;
  payloadJson: string;
  prevHash: string;
  hash: string;
  createdAt: string;
}

/**
 * Appends one event to a circle's chain with optimistic concurrency:
 * the UPDATE only succeeds if the head we read is still the head.
 */
export async function appendEvent(
  db: D1Database,
  circleId: string,
  type: EventType,
  payload: Record<string, unknown>,
): Promise<AppendedEvent> {
  const payloadJson = canonicalJson(payload);
  for (let attempt = 0; attempt < 3; attempt++) {
    const circle = await db
      .prepare('SELECT chain_head, chain_length FROM circles WHERE id = ?')
      .bind(circleId)
      .first<{ chain_head: string; chain_length: number }>();
    if (!circle) throw new AppError(404, 'not_found', 'Circle not found');

    const seq = circle.chain_length + 1;
    const id = ulid();
    const createdAt = new Date().toISOString();
    const hash = await sha256Hex(hashInput(circle.chain_head, type, payloadJson));

    const results = await db.batch([
      db
        .prepare(
          'INSERT INTO events (id, circle_id, seq, type, payload_json, prev_hash, hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .bind(id, circleId, seq, type, payloadJson, circle.chain_head, hash, createdAt),
      db
        .prepare('UPDATE circles SET chain_head = ?, chain_length = ? WHERE id = ? AND chain_head = ?')
        .bind(hash, seq, circleId, circle.chain_head),
    ]);

    if ((results[1]?.meta.changes ?? 0) === 1) {
      return { id, seq, type, payloadJson, prevHash: circle.chain_head, hash, createdAt };
    }
    await new Promise((r) => setTimeout(r, 15 * (attempt + 1)));
  }
  throw new AppError(409, 'chain_conflict', 'Could not append to the chain, please retry');
}

export interface ChainEvent {
  seq: number;
  type: string;
  payload_json: string;
  prev_hash: string;
  hash: string;
}

/** Recomputes the whole chain in the given order and compares it with the known head. */
export async function verifyChain(events: ChainEvent[], head: string): Promise<VerifyResult> {
  let prev = GENESIS_HASH;
  for (let i = 0; i < events.length; i++) {
    const e = events[i]!;
    if (e.seq !== i + 1) return { valid: false, brokenAt: e.seq, reason: `unexpected seq ${e.seq} at position ${i + 1}` };
    if (e.prev_hash !== prev) return { valid: false, brokenAt: e.seq, reason: 'previous hash mismatch' };
    const h = await sha256Hex(hashInput(e.prev_hash, e.type, e.payload_json));
    if (h !== e.hash) return { valid: false, brokenAt: e.seq, reason: 'hash mismatch' };
    prev = h;
  }
  if (prev !== head) return { valid: false, brokenAt: null, reason: 'head mismatch' };
  return { valid: true, brokenAt: null };
}
