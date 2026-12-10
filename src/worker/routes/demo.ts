import { Hono } from 'hono';
import { getCircle, listEvents, listMembers } from '../db/queries';
import { AppError } from '../middleware/errors';
import { newSession, setSessionCookie } from '../middleware/session';
import type { AppEnv } from '../middleware/scope';
import { newToken, tokenHash } from '../services/tokens';

/**
 * Demo-only entry: opens the labeled demo circle as its owner and returns a
 * fresh member link for the person with pending confirmations. Deliberately
 * unauthenticated, and deliberately restricted to is_demo circles.
 */
export const demo = new Hono<AppEnv>().post('/session', async (c) => {
  const row = await c.env.DB.prepare('SELECT id FROM circles WHERE is_demo = 1 ORDER BY created_at DESC LIMIT 1').first<{ id: string }>();
  if (!row) throw new AppError(404, 'no_demo', 'No demo book is seeded yet');
  const circle = await getCircle(c.env.DB, row.id);
  if (!circle) throw new AppError(404, 'no_demo', 'No demo book is seeded yet');

  const members = (await listMembers(c.env.DB, row.id)).results;
  const events = (await listEvents(c.env.DB, row.id)).results;
  const decided = new Set(
    events
      .filter((e) => e.type === 'confirm' || e.type === 'dispute')
      .map((e) => (JSON.parse(e.payload_json) as { refEventId: string }).refEventId),
  );
  const pendingRoundId = events
    .filter((e) => e.type === 'contribution' && !decided.has(e.id))
    .map((e) => (JSON.parse(e.payload_json) as { roundId?: string }).roundId)
    .find(Boolean);
  const pendingRound = pendingRoundId
    ? await c.env.DB.prepare('SELECT idx, beneficiary_member_id FROM rounds WHERE id = ?').bind(pendingRoundId).first<{ idx: number; beneficiary_member_id: string }>()
    : null;
  const target = members.find((m) => m.id === pendingRound?.beneficiary_member_id) ?? members[0];
  if (!target) throw new AppError(404, 'no_demo', 'The demo book has no members');

  await setSessionCookie(c, c.env.SESSION_SECRET, newSession('admin', row.id));
  const token = newToken();
  await c.env.DB.prepare('UPDATE members SET invite_token_hash = ? WHERE id = ?').bind(await tokenHash(token), target.id).run();

  return c.json({
    circleId: row.id,
    memberName: target.name,
    memberLink: `/m/${token}`,
    roundIdx: pendingRound?.idx ?? null,
  });
});
