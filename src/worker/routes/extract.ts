import { Hono } from 'hono';
import { extractSchema } from '@/shared/schemas';
import { extractFromEvidence } from '../llm/extract';
import { requireCircleMember, type AppEnv } from '../middleware/scope';

export const extraction = new Hono<AppEnv>().post('/:id/extract', requireCircleMember, async (c) => {
  const { evidenceId } = extractSchema.parse(await c.req.json());
  const result = await extractFromEvidence(c.env, c.env.DB, c.req.param('id'), evidenceId);
  return c.json(result);
});
