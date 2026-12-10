import { Hono } from 'hono';
import type { AppEnv } from '../middleware/scope';
import { AppError } from '../middleware/errors';
import { seedDemo } from '../services/seed';
import { timingSafeEqual } from '../services/tokens';

/** Demo seeding is only available when SEED_TOKEN is configured. */
export const dev = new Hono<AppEnv>().post('/seed', async (c) => {
  const expected = c.env.SEED_TOKEN;
  if (!expected) throw new AppError(404, 'not_found', 'Not available');
  const provided = c.req.header('x-seed-token');
  if (!provided || !timingSafeEqual(provided, expected)) throw new AppError(401, 'unauthorized', 'Bad seed token');

  const result = await seedDemo(c.env.DB);
  const origin = c.env.APP_BASE_URL || new URL(c.req.url).origin;
  return c.json({
    circleId: result.circleId,
    adminLink: `${origin}/c/${result.circleId}?admin=${result.adminToken}`,
    invites: result.invites.map((i) => ({ name: i.name, link: `${origin}/m/${i.link}` })),
  });
});
