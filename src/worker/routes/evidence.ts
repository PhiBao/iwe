import { Hono } from 'hono';
import { evidenceTextSchema } from '@/shared/schemas';
import { getEvidence, listEvidence } from '../db/queries';
import { AppError } from '../middleware/errors';
import { requireCircleMember, type AppEnv } from '../middleware/scope';
import { addFileEvidence, addTextEvidence } from '../services/evidence';

/** Mounted at /api/circles */
export const circleEvidence = new Hono<AppEnv>()
  .post('/:id/evidence/text', requireCircleMember, async (c) => {
    const input = evidenceTextSchema.parse(await c.req.json());
    const session = c.get('session');
    const added = await addTextEvidence(c.env.DB, c.req.param('id'), session.memberId ?? null, input.text, input.source);
    return c.json(added, 201);
  })
  .post('/:id/evidence/file', requireCircleMember, async (c) => {
    const form = await c.req.formData();
    const file = form.get('file');
    if (!(file instanceof File)) throw new AppError(400, 'missing_file', 'Attach a file field named "file"');
    const session = c.get('session');
    const added = await addFileEvidence(c.env, c.env.DB, c.req.param('id'), session.memberId ?? null, file);
    return c.json(added, 201);
  })
  .get('/:id/evidence', requireCircleMember, async (c) => {
    const rows = await listEvidence(c.env.DB, c.req.param('id'));
    return c.json({ evidence: rows.results });
  });

/** Mounted at /api/evidence */
export const evidence = new Hono<AppEnv>()
  .get('/:id/file', async (c) => {
    const session = c.get('session');
    if (!session) throw new AppError(401, 'unauthorized', 'Sign in first');
    const row = await getEvidence(c.env.DB, c.req.param('id'));
    if (!row || row.circle_id !== session.circleId) throw new AppError(404, 'not_found', 'Evidence not found');
    if (!row.r2_key || !c.env.EVIDENCE) throw new AppError(404, 'not_found', 'No stored file');
    const object = await c.env.EVIDENCE.get(row.r2_key);
    if (!object) throw new AppError(404, 'not_found', 'File missing');
    return new Response(object.body, {
      headers: {
        'content-type': row.mime ?? 'application/octet-stream',
        'x-content-type-options': 'nosniff',
        'cache-control': 'private, max-age=300',
      },
    });
  })
  .delete('/:id', async (c) => {
    const session = c.get('session');
    if (!session) throw new AppError(401, 'unauthorized', 'Sign in first');
    if (session.role !== 'admin') throw new AppError(403, 'forbidden', 'Only the book owner can delete evidence');
    const row = await getEvidence(c.env.DB, c.req.param('id'));
    if (!row || row.circle_id !== session.circleId) throw new AppError(404, 'not_found', 'Evidence not found');
    if (row.r2_key && c.env.EVIDENCE) await c.env.EVIDENCE.delete(row.r2_key);
    await c.env.DB.prepare('DELETE FROM evidence WHERE id = ?').bind(row.id).run();
    return c.json({ ok: true });
  });
