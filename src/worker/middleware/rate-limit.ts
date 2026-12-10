import { LIMITS } from '@/shared/constants';
import { todayISO } from '@/shared/dates';
import { AppError } from './errors';

/** Counts one unit against a key's daily budget; throws 429 when exhausted. */
export async function enforceRateLimitKey(db: D1Database, key: string, limit: number): Promise<void> {
  const day = todayISO();
  const row = await db
    .prepare('SELECT count FROM rate_limits WHERE circle_id = ? AND day = ?')
    .bind(key, day)
    .first<{ count: number }>();
  if ((row?.count ?? 0) >= limit) {
    throw new AppError(429, 'rate_limited', 'Daily limit reached. Try again tomorrow.');
  }
  await db
    .prepare(
      `INSERT INTO rate_limits (circle_id, day, count) VALUES (?, ?, 1)
       ON CONFLICT(circle_id, day) DO UPDATE SET count = count + 1`,
    )
    .bind(key, day)
    .run();
}

export function enforceRateLimit(db: D1Database, circleId: string, limit: number): Promise<void> {
  return enforceRateLimitKey(db, circleId, limit);
}

