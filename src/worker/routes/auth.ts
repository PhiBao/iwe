import { Hono } from 'hono';
import { z } from 'zod';
import { getCircleByAdminHash, getMemberByInviteHash } from '../db/queries';
import { AppError } from '../middleware/errors';
import { getSession, newSession, setSessionCookie } from '../middleware/session';
import type { AppEnv } from '../middleware/scope';
import { tokenHash } from '../services/tokens';

const tokenBody = z.object({ token: z.string().min(10).max(200) });

export const auth = new Hono<AppEnv>()
  .post('/admin', async (c) => {
    const { token } = tokenBody.parse(await c.req.json());
    const circle = await getCircleByAdminHash(c.env.DB, await tokenHash(token));
    if (!circle) throw new AppError(401, 'invalid_token', 'That link is not valid');
    const session = newSession('admin', circle.id);
    await setSessionCookie(c, c.env.SESSION_SECRET, session);
    return c.json({ ok: true, circleId: circle.id, role: 'admin' });
  })
  .post('/member', async (c) => {
    const { token } = tokenBody.parse(await c.req.json());
    const member = await getMemberByInviteHash(c.env.DB, await tokenHash(token));
    if (!member) throw new AppError(401, 'invalid_token', 'That link is not valid');
    if (!member.joined_at) {
      await c.env.DB.prepare('UPDATE members SET joined_at = ? WHERE id = ?').bind(new Date().toISOString(), member.id).run();
    }
    const session = newSession('member', member.circle_id, member.id);
    await setSessionCookie(c, c.env.SESSION_SECRET, session);
    return c.json({ ok: true, circleId: member.circle_id, memberId: member.id, role: 'member' });
  })
  .get('/me', async (c) => {
    const session = await getSession(c, c.env.SESSION_SECRET);
    if (!session) throw new AppError(401, 'unauthorized', 'No session');
    return c.json({ session });
  });
