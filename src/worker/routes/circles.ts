import { Hono } from 'hono';
import { createCircleSchema } from '@/shared/schemas';
import { getCircle, listMembers, listRounds } from '../db/queries';
import { AppError } from '../middleware/errors';
import { enforceRateLimitKey } from '../middleware/rate-limit';
import { requireCircleMember, type AppEnv } from '../middleware/scope';
import { createCircle } from '../services/circles';
import { getLedgerPage } from '../services/ledger';

export const circles = new Hono<AppEnv>()
  .post('/', async (c) => {
    const ip = c.req.header('cf-connecting-ip') ?? 'unknown';
    await enforceRateLimitKey(c.env.DB, `ip:${ip}`, 20);
    const input = createCircleSchema.parse(await c.req.json());
    const created = await createCircle(c.env.DB, input);
    const origin = c.env.APP_BASE_URL || new URL(c.req.url).origin;
    return c.json(
      {
        circleId: created.circleId,
        adminLink: `${origin}/c/${created.circleId}?admin=${created.adminToken}`,
        invites: created.invites.map((i) => ({ memberId: i.memberId, name: i.name, link: `${origin}/m/${i.token}` })),
      },
      201,
    );
  })
  .get('/:id', requireCircleMember, async (c) => {    const circle = await getCircle(c.env.DB, c.req.param('id'));
    if (!circle) throw new AppError(404, 'not_found', 'Book not found');
    const members = await listMembers(c.env.DB, circle.id);
    const rounds = await listRounds(c.env.DB, circle.id);
    return c.json({
      circle: {
        id: circle.id,
        name: circle.name,
        contributionKobo: circle.contribution_kobo,
        frequency: circle.frequency,
        rotationMode: circle.rotation_mode,
        startDate: circle.start_date,
        chainHead: circle.chain_head,
        chainLength: circle.chain_length,
        isDemo: Boolean(circle.is_demo),
        createdAt: circle.created_at,
      },
      members: members.results.map((m) => ({
        id: m.id,
        name: m.name,
        phone: m.phone,
        payoutPosition: m.payout_position,
        joinedAt: m.joined_at,
      })),
      rounds: rounds.results.map((r) => ({
        id: r.id,
        idx: r.idx,
        dueDate: r.due_date,
        beneficiaryMemberId: r.beneficiary_member_id,
        status: r.status,
      })),
    });
  })
  .get('/:id/ledger', requireCircleMember, async (c) => {
    return c.json(await getLedgerPage(c.env.DB, c.req.param('id')));
  });
