import { Hono } from 'hono';
import { confirmSchema, disputeSchema } from '@/shared/schemas';
import { AppError } from '../middleware/errors';
import { requireSession, type AppEnv } from '../middleware/scope';
import { confirmOrDispute } from '../services/member-view';

/** Mounted at /api */
export const events = new Hono<AppEnv>()
  .post('/events/:id/confirm', requireSession, async (c) => {
    const body = await c.req.json().catch(() => ({}));
    const { note } = confirmSchema.parse(body);
    const session = c.get('session');
    const event = await confirmOrDispute(c.env.DB, session, c.req.param('id'), 'confirm', note);
    return c.json({ event });
  })
  .post('/events/:id/dispute', requireSession, async (c) => {
    const { note } = disputeSchema.parse(await c.req.json());
    const session = c.get('session');
    const event = await confirmOrDispute(c.env.DB, session, c.req.param('id'), 'dispute', note);
    return c.json({ event });
  })
  .get('/member/me', requireSession, async (c) => {
    const session = c.get('session');
    if (!session.memberId) throw new AppError(403, 'forbidden', 'Open your member link to see this page');
    const { getMemberPage } = await import('../services/member-view');
    const page = await getMemberPage(c.env.DB, session.circleId, session.memberId);
    return c.json(page);
  });
