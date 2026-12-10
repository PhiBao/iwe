/**
 * All SQL lives here. Row interfaces mirror the D1 schema (snake_case);
 * domain types live in src/shared/types.ts.
 */

export interface CircleRow {
  id: string;
  name: string;
  contribution_kobo: number;
  frequency: 'weekly' | 'monthly';
  rotation_mode: 'fixed' | 'draw';
  draw_seed: string | null;
  start_date: string;
  admin_token_hash: string;
  chain_head: string;
  chain_length: number;
  is_demo: number;
  created_at: string;
}

export interface MemberRow {
  id: string;
  circle_id: string;
  name: string;
  phone: string | null;
  aliases_json: string;
  payout_position: number;
  invite_token_hash: string;
  joined_at: string | null;
  created_at: string;
}

export interface RoundRow {
  id: string;
  circle_id: string;
  idx: number;
  due_date: string;
  beneficiary_member_id: string;
  status: 'open' | 'settled';
  expected_members: number;
}

export interface EvidenceRow {
  id: string;
  circle_id: string;
  kind: 'text' | 'image';
  source: 'chat' | 'receipt' | 'manual';
  sha256: string;
  r2_key: string | null;
  text_content: string | null;
  mime: string | null;
  uploaded_by_member_id: string | null;
  created_at: string;
}

export interface ProposalRow {
  id: string;
  circle_id: string;
  evidence_id: string;
  raw_member_name: string | null;
  amount_kobo: number | null;
  paid_at: string | null;
  bank: string | null;
  reference: string | null;
  transfer_status: string;
  confidence: number;
  source_quote: string;
  matched_member_id: string | null;
  matched_round_id: string | null;
  match_kind: string;
  anomaly_json: string;
  status: 'proposed' | 'accepted' | 'rejected';
  created_at: string;
}

export interface EventRow {
  id: string;
  circle_id: string;
  seq: number;
  type: 'contribution' | 'payout' | 'adjustment' | 'confirm' | 'dispute';
  payload_json: string;
  prev_hash: string;
  hash: string;
  created_at: string;
}

export function getCircle(db: D1Database, id: string) {
  return db.prepare('SELECT * FROM circles WHERE id = ?').bind(id).first<CircleRow>();
}

export function getCircleByAdminHash(db: D1Database, hash: string) {
  return db.prepare('SELECT * FROM circles WHERE admin_token_hash = ?').bind(hash).first<CircleRow>();
}

export function listMembers(db: D1Database, circleId: string) {
  return db.prepare('SELECT * FROM members WHERE circle_id = ? ORDER BY payout_position').bind(circleId).all<MemberRow>();
}

export function getMember(db: D1Database, id: string) {
  return db.prepare('SELECT * FROM members WHERE id = ?').bind(id).first<MemberRow>();
}

export function getMemberByInviteHash(db: D1Database, hash: string) {
  return db.prepare('SELECT * FROM members WHERE invite_token_hash = ?').bind(hash).first<MemberRow>();
}

export function listRounds(db: D1Database, circleId: string) {
  return db.prepare('SELECT * FROM rounds WHERE circle_id = ? ORDER BY idx').bind(circleId).all<RoundRow>();
}

export function getRound(db: D1Database, id: string) {
  return db.prepare('SELECT * FROM rounds WHERE id = ?').bind(id).first<RoundRow>();
}

export function listEvents(db: D1Database, circleId: string) {
  return db.prepare('SELECT * FROM events WHERE circle_id = ? ORDER BY seq').bind(circleId).all<EventRow>();
}

export function getEvent(db: D1Database, id: string) {
  return db.prepare('SELECT * FROM events WHERE id = ?').bind(id).first<EventRow>();
}

export function listProposals(db: D1Database, circleId: string, status?: string) {
  if (status) {
    return db
      .prepare('SELECT * FROM proposals WHERE circle_id = ? AND status = ? ORDER BY created_at DESC')
      .bind(circleId, status)
      .all<ProposalRow>();
  }
  return db.prepare('SELECT * FROM proposals WHERE circle_id = ? ORDER BY created_at DESC').bind(circleId).all<ProposalRow>();
}

export function getProposal(db: D1Database, id: string) {
  return db.prepare('SELECT * FROM proposals WHERE id = ?').bind(id).first<ProposalRow>();
}

export function listEvidence(db: D1Database, circleId: string) {
  return db
    .prepare(
      'SELECT id, circle_id, kind, source, sha256, mime, uploaded_by_member_id, created_at FROM evidence WHERE circle_id = ? ORDER BY created_at DESC',
    )
    .bind(circleId)
    .all<Omit<EvidenceRow, 'r2_key' | 'text_content'>>();
}

export function getEvidence(db: D1Database, id: string) {
  return db.prepare('SELECT * FROM evidence WHERE id = ?').bind(id).first<EvidenceRow>();
}

export function bumpRateLimit(db: D1Database, circleId: string, day: string, limit: number) {
  return db
    .prepare(
      `INSERT INTO rate_limits (circle_id, day, count) VALUES (?, ?, 1)
       ON CONFLICT(circle_id, day) DO UPDATE SET count = count + 1 WHERE count < ?`,
    )
    .bind(circleId, day, limit)
    .run();
}
