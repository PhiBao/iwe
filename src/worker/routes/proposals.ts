import { Hono } from 'hono';
import { manualEventSchema, proposalPatchSchema } from '@/shared/schemas';
import { listProposals } from '../db/queries';
import { AppError } from '../middleware/errors';
import { requireAdmin, requireCircleMember, requireSession, type AppEnv } from '../middleware/scope';
import { acceptProposal, recordManualEvent, rejectProposal } from '../services/entries';

/** Mounted at /api */
export const proposals = new Hono<AppEnv>()
  .get('/circles/:id/proposals', requireCircleMember, async (c) => {
    const status = c.req.query('status');
    const rows = await listProposals(c.env.DB, c.req.param('id'), status);
    return c.json({
      proposals: rows.results.map((p) => ({
        id: p.id,
        evidenceId: p.evidence_id,
        rawMemberName: p.raw_member_name,
        amountKobo: p.amount_kobo,
        paidAt: p.paid_at,
        bank: p.bank,
        reference: p.reference,
        transferStatus: p.transfer_status,
        confidence: p.confidence,
        sourceQuote: p.source_quote,
        matchedMemberId: p.matched_member_id,
        matchedRoundId: p.matched_round_id,
        matchKind: p.match_kind,
        anomalies: JSON.parse(p.anomaly_json) as string[],
        status: p.status,
        createdAt: p.created_at,
      })),
    });
  })
  .patch('/proposals/:id', requireSession, requireAdmin, async (c) => {
    const input = proposalPatchSchema.parse(await c.req.json());
    const session = c.get('session');
    if (input.action === 'reject') {
      await rejectProposal(c.env.DB, session, c.req.param('id'));
      return c.json({ ok: true });
    }
    const event = await acceptProposal(c.env.DB, session, c.req.param('id'), {
      memberId: input.memberId,
      roundId: input.roundId,
      amountKobo: input.amountKobo,
    });
    return c.json({ event });
  })
  .post('/circles/:id/events', requireCircleMember, requireAdmin, async (c) => {
    const input = manualEventSchema.parse(await c.req.json());
    const session = c.get('session');
    if (!session) throw new AppError(401, 'unauthorized', 'Sign in first');
    const event = await recordManualEvent(c.env.DB, session, c.req.param('id'), input);
    return c.json({ event }, 201);
  });
