import { z } from 'zod';

export const memberInputSchema = z.object({
  name: z.string().trim().min(2).max(60),
  phone: z.string().trim().max(20).optional().nullable(),
  aliases: z.array(z.string().trim().min(1).max(60)).max(5).optional(),
});

export const createCircleSchema = z.object({
  name: z.string().trim().min(2).max(80),
  contributionKobo: z.number().int().positive().max(100_000_000),
  frequency: z.enum(['weekly', 'monthly']),
  rotationMode: z.enum(['fixed', 'draw']),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  members: z.array(memberInputSchema).min(2).max(20),
});

export const evidenceTextSchema = z.object({
  text: z.string().trim().min(1).max(50_000),
  source: z.enum(['chat', 'receipt', 'manual']).default('chat'),
});

export const extractSchema = z.object({ evidenceId: z.string().min(1) });

export const proposalPatchSchema = z.object({
  action: z.enum(['accept', 'reject']),
  memberId: z.string().optional(),
  roundId: z.string().optional(),
  amountKobo: z.number().int().positive().optional(),
});

export const confirmSchema = z.object({ note: z.string().trim().max(500).optional() });
export const disputeSchema = z.object({ note: z.string().trim().min(3).max(500) });

export const payoutSchema = z.object({
  amountKobo: z.number().int().positive().max(100_000_000).optional(),
  paidAt: z.string().optional(),
  note: z.string().trim().max(500).optional(),
});

export const manualEventSchema = z.object({
  type: z.enum(['contribution', 'payout', 'adjustment']),
  memberId: z.string().optional(),
  roundId: z.string().optional(),
  amountKobo: z.number().int().positive().optional(),
  paidAt: z.string().optional(),
  note: z.string().trim().max(500).optional(),
});

export const extractedTransferSchema = z.object({
  member_name_raw: z.string().nullable(),
  amount_kobo: z.number().int().positive().nullable(),
  paid_at: z.string().nullable(),
  bank: z.string().nullable(),
  reference: z.string().nullable(),
  transfer_status: z.enum(['successful', 'failed', 'pending', 'unknown']),
  direction: z.enum(['incoming', 'outgoing', 'unknown']).default('unknown'),
  confidence: z.number().min(0).max(1).default(0.5),
  source_quote: z.string().default(''),
});

export const extractionResultSchema = z.object({
  transfers: z.array(extractedTransferSchema).max(50),
});

export type CreateCircleInput = z.infer<typeof createCircleSchema>;
export type ExtractionResultInput = z.infer<typeof extractionResultSchema>;
