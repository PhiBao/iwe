import { LIMITS } from '@/shared/constants';
import { ulid } from '@/shared/ids';
import type { Env } from '../env';
import { AppError } from '../middleware/errors';
import { sha256Hex } from './chain';

export interface AddedEvidence {
  id: string;
  sha256: string;
  mime: string | null;
}

export async function addTextEvidence(
  db: D1Database,
  circleId: string,
  memberId: string | null,
  text: string,
  source: 'chat' | 'receipt' | 'manual',
): Promise<AddedEvidence> {
  const id = ulid();
  const sha256 = await sha256Hex(text);
  await db
    .prepare(
      `INSERT INTO evidence (id, circle_id, kind, source, sha256, r2_key, text_content, mime, uploaded_by_member_id, created_at)
       VALUES (?, ?, 'text', ?, ?, NULL, ?, NULL, ?, ?)`,
    )
    .bind(id, circleId, source, sha256, text, memberId, new Date().toISOString())
    .run();
  return { id, sha256, mime: null };
}

export function detectImageMime(bytes: Uint8Array): 'image/png' | 'image/jpeg' | null {
  if (bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png';
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  return null;
}

export async function addFileEvidence(
  env: Env,
  db: D1Database,
  circleId: string,
  memberId: string | null,
  file: File,
): Promise<AddedEvidence> {
  if (!env.EVIDENCE) throw new AppError(500, 'storage_missing', 'Evidence storage is not configured');
  if (file.size > LIMITS.maxUploadBytes) {
    throw new AppError(413, 'too_large', `Files are limited to ${Math.round(LIMITS.maxUploadBytes / 1024 / 1024)} MB`);
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = detectImageMime(bytes);
  if (!mime) throw new AppError(415, 'unsupported_type', 'Only PNG and JPEG receipts are supported');

  const id = ulid();
  const sha256 = await sha256Hex(bytes);
  const key = `circles/${circleId}/${id}`;
  await env.EVIDENCE.put(key, bytes, { httpMetadata: { contentType: mime } });
  await db
    .prepare(
      `INSERT INTO evidence (id, circle_id, kind, source, sha256, r2_key, text_content, mime, uploaded_by_member_id, created_at)
       VALUES (?, ?, 'image', 'receipt', ?, ?, NULL, ?, ?, ?)`,
    )
    .bind(id, circleId, sha256, key, mime, memberId, new Date().toISOString())
    .run();
  return { id, sha256, mime };
}
