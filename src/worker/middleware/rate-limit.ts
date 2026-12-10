import { todayISO } from '@/shared/dates';
import { AppError } from './errors';

/** Counts one unit against a circle's daily budget; throws 429 when exhausted. */
export async function enforceRateLimit(db: D1Database, circleId: string, limit: number): Promise<void> {
  const day = todayISO();
  const row = await db
    .prepare('SELECT count FROM rate_limits WHERE circle_id = ? AND day = ?')
    .bind(circleId, day)
    .first<{ count: number }>();
  if ((row?.count ?? 0) >= limit) {
    throw new AppError(429, 'rate_limited', 'Daily limit reached for this book. Try again tomorrow.');
  }
  await db
    .prepare(
      `INSERT INTO rate_limits (circle_id, day, count) VALUES (?, ?, 1)
       ON CONFLICT(circle_id, day) DO UPDATE SET count = count + 1`,
    )
    .bind(circleId, day)
    .run();
}
