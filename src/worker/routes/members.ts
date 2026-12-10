import { Hono } from 'hono';
import { memberInputSchema } from '@/shared/schemas';
import { LIMITS } from '@/shared/constants';
import { ulid } from '@/shared/ids';
import { addDaysISO, addMonthsClamped, todayISO } from '@/shared/dates';
import { getCircle, getMember, listMembers, listRounds } from '../db/queries';
import { AppError } from '../middleware/errors';
import { requireAdmin, requireCircleMember, requireSession, type AppEnv } from '../middleware/scope';
import { newToken, tokenHash } from '../services/tokens';

/** Mounted at /api/circles - admin adds a member and gets a one-time link. */
export const circleMembers = new Hono<AppEnv>().post('/:id/members', requireCircleMember, requireAdmin, async (c) => {
  const input = memberInputSchema.parse(await c.req.json());
  const circle = await getCircle(c.env.DB, c.req.param('id'));
  if (!circle) throw new AppError(404, 'not_found', 'Book not found');
  const members = (await listMembers(c.env.DB, circle.id)).results;
  if (members.length >= LIMITS.maxMembers) throw new AppError(400, 'too_many_members', `A book holds at most ${LIMITS.maxMembers} members`);

  const id = ulid();
  const token = newToken();
  const position = Math.max(0, ...members.map((m) => m.payout_position)) + 1;
  await c.env.DB.prepare(
    `INSERT INTO members (id, circle_id, name, phone, aliases_json, payout_position, invite_token_hash, joined_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?)`,
  )
    .bind(id, circle.id, input.name, input.phone ?? null, JSON.stringify(input.aliases ?? []), position, await tokenHash(token), new Date().toISOString())
    .run();

  // Extend the rotation with one round for the new member.
  const rounds = (await listRounds(c.env.DB, circle.id)).results;
  const last = rounds[rounds.length - 1];
  if (last) {
    const dueDate = circle.frequency === 'weekly' ? addDaysISO(last.due_date, 7) : addMonthsClamped(last.due_date, 1);
    await c.env.DB.prepare(
      `INSERT INTO rounds (id, circle_id, idx, due_date, beneficiary_member_id, status, expected_members) VALUES (?, ?, ?, ?, ?, 'open', ?)`,
    )
      .bind(ulid(), circle.id, last.idx + 1, dueDate, id, members.length + 1)
      .run();
  }

  return c.json({ member: { id, name: input.name, payoutPosition: position }, link: `/m/${token}` }, 201);
});

/** Mounted at /api/members - regenerate a member's invite link (old one stops working). */
export const members = new Hono<AppEnv>().post('/:id/invite', requireSession, requireAdmin, async (c) => {
  const session = c.get('session');
  const member = await getMember(c.env.DB, c.req.param('id'));
  if (!member || member.circle_id !== session.circleId) throw new AppError(404, 'not_found', 'Member not found');
  const token = newToken();
  await c.env.DB.prepare('UPDATE members SET invite_token_hash = ? WHERE id = ?').bind(await tokenHash(token), member.id).run();
  return c.json({ link: `/m/${token}`, memberId: member.id, name: member.name });
});

/** Mounted at /api/rounds - the beneficiary records that they collected the pot. */
export const roundActions = new Hono<AppEnv>().post('/:roundId/payout', requireSession, async (c) => {
  const session = c.get('session');
  const round = await c.env.DB.prepare('SELECT * FROM rounds WHERE id = ?').bind(c.req.param('roundId')).first<{
    id: string;
    circle_id: string;
    idx: number;
    beneficiary_member_id: string;
  }>();
  if (!round) throw new AppError(404, 'not_found', 'Round not found');
  if (round.circle_id !== session.circleId) throw new AppError(403, 'forbidden', 'Not your book');
  if (session.role !== 'admin' && session.memberId !== round.beneficiary_member_id) {
    throw new AppError(403, 'forbidden', 'Only the member collecting this round can record the payout');
  }

  const events = await c.env.DB.prepare('SELECT * FROM events WHERE circle_id = ? AND type = ?')
    .bind(round.circle_id, 'payout')
    .all<{ payload_json: string }>();
  const already = events.results.some((e) => (JSON.parse(e.payload_json) as { roundId?: string }).roundId === round.id);
  if (already) throw new AppError(409, 'already_paid_out', 'This round was already recorded as collected');

  const body = await c.req.json().catch(() => ({}));
  const circle = await getCircle(c.env.DB, round.circle_id);
  const memberCount = (await listMembers(c.env.DB, round.circle_id)).results.length;
  const pot = (circle?.contribution_kobo ?? 0) * memberCount;
  const { appendEvent } = await import('../services/chain');
  const event = await appendEvent(c.env.DB, round.circle_id, 'payout', {
    memberId: round.beneficiary_member_id,
    roundId: round.id,
    amountKobo: typeof body.amountKobo === 'number' && body.amountKobo > 0 ? body.amountKobo : pot,
    paidAt: typeof body.paidAt === 'string' && body.paidAt ? body.paidAt : new Date(todayISO()).toISOString(),
    ...(typeof body.note === 'string' && body.note ? { note: body.note.slice(0, 500) } : {}),
  });
  return c.json({ event });
});
