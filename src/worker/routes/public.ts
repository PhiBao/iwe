import { Hono } from 'hono';
import { getCircle, listEvents, listMembers, listRounds } from '../db/queries';
import { AppError } from '../middleware/errors';
import type { AppEnv } from '../middleware/scope';
import { verifyChain } from '../services/chain';

interface EventRowLite {  id: string;
  seq: number;
  type: string;
  payload_json: string;
  hash: string;
  created_at: string;
}

function publicEvent(e: EventRowLite, nameById: Map<string, string>, roundIdx: Map<string, number>, decisions: Map<string, string>) {
  const p = JSON.parse(e.payload_json) as {
    memberId?: string;
    roundId?: string;
    amountKobo?: number;
    paidAt?: string;
    refEventId?: string;
    note?: string;
  };
  const status = p.refEventId ? undefined : decisions.get(e.id);
  return {
    seq: e.seq,
    type: e.type,
    when: p.paidAt ?? e.created_at,
    amountKobo: p.amountKobo ?? null,
    memberName: p.memberId ? nameById.get(p.memberId) ?? 'Member' : null,
    roundIdx: p.roundId ? roundIdx.get(p.roundId) ?? null : null,
    status: status ? (status === 'confirm' ? 'confirmed' : 'disputed') : e.type === 'contribution' || e.type === 'payout' ? 'pending' : null,
    note: p.note ?? null,
    hash: e.hash,
  };
}

/** "demo" resolves to the current demo circle so the landing page can link to it stably. */
async function resolveCircleId(db: D1Database, id: string): Promise<string> {
  if (id !== 'demo') return id;
  const row = await db
    .prepare('SELECT id FROM circles WHERE is_demo = 1 ORDER BY created_at DESC LIMIT 1')
    .first<{ id: string }>();
  return row?.id ?? id;
}

/** Mounted at /api/public - no session required, but no private data is exposed. */
export const publicRoutes = new Hono<AppEnv>()
  .get('/circles/:id', async (c) => {
    const circle = await getCircle(c.env.DB, await resolveCircleId(c.env.DB, c.req.param('id')));
    if (!circle) throw new AppError(404, 'not_found', 'Book not found');
    const members = (await listMembers(c.env.DB, circle.id)).results;
    const rounds = (await listRounds(c.env.DB, circle.id)).results;
    const events = (await listEvents(c.env.DB, circle.id)).results;
    const chain = await verifyChain(events, circle.chain_head);

    const nameById = new Map(members.map((m) => [m.id, m.name]));
    const roundIdx = new Map(rounds.map((r) => [r.id, r.idx]));
    const decisions = new Map<string, string>();
    for (const e of events) {
      if (e.type === 'confirm' || e.type === 'dispute') {
        const p = JSON.parse(e.payload_json) as { refEventId: string };
        decisions.set(p.refEventId, e.type);
      }
    }

    return c.json({
      circle: { id: circle.id, name: circle.name, isDemo: Boolean(circle.is_demo), startDate: circle.start_date },
      members: members.map((m) => ({ name: m.name, position: m.payout_position })),
      rounds: rounds.map((r) => ({ idx: r.idx, dueDate: r.due_date, beneficiaryName: nameById.get(r.beneficiary_member_id) ?? 'Member' })),
      events: events.map((e) => publicEvent(e, nameById, roundIdx, decisions)),
      chain: { head: circle.chain_head, length: circle.chain_length, valid: chain.valid, brokenAt: chain.brokenAt },
    });
  })
  .get('/circles/:id/proof', async (c) => {
    const circle = await getCircle(c.env.DB, await resolveCircleId(c.env.DB, c.req.param('id')));
    if (!circle) throw new AppError(404, 'not_found', 'Book not found');
    const events = (await listEvents(c.env.DB, circle.id)).results;
    return c.json({
      version: 1,
      circleId: circle.id,
      circleName: circle.name,
      head: circle.chain_head,
      length: circle.chain_length,
      events: events.map((e) => ({ seq: e.seq, type: e.type, payloadJson: e.payload_json, prevHash: e.prev_hash, hash: e.hash })),
      verify: 'node scripts/verify.mjs <this-file>.json',
    });
  });
