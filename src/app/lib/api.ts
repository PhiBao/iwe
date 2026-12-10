export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
  }
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const isForm = init?.body instanceof FormData;
  const res = await fetch(path, {
    ...init,
    credentials: 'same-origin',
    headers: {
      ...(init?.body && !isForm ? { 'content-type': 'application/json' } : {}),
      ...init?.headers,
    },
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new ApiError(res.status, data?.error?.message ?? 'Request failed', data?.error?.code);
  return data as T;
}

export interface CircleResponse {
  circle: {
    id: string;
    name: string;
    contributionKobo: number;
    frequency: 'weekly' | 'monthly';
    rotationMode: 'fixed' | 'draw';
    startDate: string;
    chainHead: string;
    chainLength: number;
    isDemo: boolean;
    createdAt: string;
  };
  members: Array<{ id: string; name: string; phone: string | null; payoutPosition: number; joinedAt: string | null }>;
  rounds: Array<{ id: string; idx: number; dueDate: string; beneficiaryMemberId: string; status: 'open' | 'settled' }>;
}

export interface EvidenceItem {
  id: string;
  circle_id: string;
  kind: 'text' | 'image';
  source: 'chat' | 'receipt' | 'manual';
  sha256: string;
  mime: string | null;
  uploaded_by_member_id: string | null;
  created_at: string;
}

export interface CreateCircleResponse {
  circleId: string;
  adminLink: string;
  invites: Array<{ memberId: string; name: string; link: string }>;
}

export function createCircleRequest(body: {
  name: string;
  contributionKobo: number;
  frequency: 'weekly' | 'monthly';
  rotationMode: 'fixed' | 'draw';
  members: Array<{ name: string; phone?: string }>;
}) {
  return api<CreateCircleResponse>('/api/circles', { method: 'POST', body: JSON.stringify(body) });
}

export function getCircle(circleId: string) {
  return api<CircleResponse>(`/api/circles/${circleId}`);
}

export interface MemberSummary {
  id: string;
  name: string;
  payoutPosition: number;
  joinedAt: string | null;
}

export interface LedgerRound {
  id: string;
  idx: number;
  dueDate: string;
  beneficiaryMemberId: string;
  beneficiaryName: string;
  potKobo: number;
  confirmedKobo: number;
  paidMemberIds: string[];
  pendingMemberIds: string[];
  settled: boolean;
  collectedKobo: number;
}

export interface LedgerEntry {
  id: string;
  seq: number;
  type: string;
  hash: string;
  createdAt: string;
  memberId: string | null;
  memberName: string | null;
  roundId: string | null;
  roundIdx: number | null;
  amountKobo: number | null;
  paidAt: string | null;
  status: 'pending' | 'confirmed' | 'disputed' | 'recorded';
  evidenceSha256: string | null;
  note: string | null;
  decidedByMemberName: string | null;
  decidedAt: string | null;
}

export interface LedgerPage {
  circle: {
    id: string;
    name: string;
    contributionKobo: number;
    frequency: 'weekly' | 'monthly';
    startDate: string;
    chainHead: string;
    chainLength: number;
    isDemo: boolean;
  };
  members: MemberSummary[];
  rounds: LedgerRound[];
  entries: LedgerEntry[];
  chain: { head: string; length: number; valid: boolean; brokenAt: number | null };
}

export function getLedger(circleId: string) {
  return api<LedgerPage>(`/api/circles/${circleId}/ledger`);
}

export function listEvidence(circleId: string) {
  return api<{ evidence: EvidenceItem[] }>(`/api/circles/${circleId}/evidence`);
}

export function addTextEvidence(circleId: string, text: string, source: 'chat' | 'receipt' | 'manual') {
  return api<{ id: string; sha256: string }>(`/api/circles/${circleId}/evidence/text`, {
    method: 'POST',
    body: JSON.stringify({ text, source }),
  });
}

export function uploadEvidence(circleId: string, file: File) {
  const form = new FormData();
  form.append('file', file);
  return api<{ id: string; sha256: string; mime: string }>(`/api/circles/${circleId}/evidence/file`, {
    method: 'POST',
    body: form,
  });
}

export function deleteEvidence(evidenceId: string) {
  return api<{ ok: boolean }>(`/api/evidence/${evidenceId}`, { method: 'DELETE' });
}

export interface ProposalItem {
  id: string;
  evidenceId: string;
  rawMemberName: string | null;
  amountKobo: number | null;
  paidAt: string | null;
  bank: string | null;
  reference: string | null;
  transferStatus: 'successful' | 'failed' | 'pending' | 'unknown';
  confidence: number;
  sourceQuote: string;
  matchedMemberId: string | null;
  matchedRoundId: string | null;
  matchKind: string;
  anomalies: string[];
  status: 'proposed' | 'accepted' | 'rejected';
  createdAt: string;
}

export function listProposals(circleId: string) {
  return api<{ proposals: ProposalItem[] }>(`/api/circles/${circleId}/proposals?status=proposed`);
}

export function readEvidence(circleId: string, evidenceId: string) {
  return api<{ proposals: number }>(`/api/circles/${circleId}/extract`, {
    method: 'POST',
    body: JSON.stringify({ evidenceId }),
  });
}

export function acceptProposal(proposalId: string, body: { memberId: string; roundId: string; amountKobo: number }) {
  return api<{ event: { id: string; hash: string } }>(`/api/proposals/${proposalId}`, {
    method: 'PATCH',
    body: JSON.stringify({ action: 'accept', ...body }),
  });
}

export function rejectProposal(proposalId: string) {
  return api<{ ok: boolean }>(`/api/proposals/${proposalId}`, {
    method: 'PATCH',
    body: JSON.stringify({ action: 'reject' }),
  });
}

export interface MemberPageData {
  circle: { id: string; name: string; contributionKobo: number; chainHead: string; chainLength: number };
  member: { id: string; name: string; payoutPosition: number };
  rounds: Array<{ id: string; idx: number; dueDate: string; beneficiaryMemberId: string }>;
  waiting: Array<{
    eventId: string;
    amountKobo: number;
    paidAt: string | null;
    payerName: string;
    roundIdx: number;
    evidenceSha256: string | null;
    evidenceId: string | null;
  }>;
  myContributions: Array<{ eventId: string; amountKobo: number; roundIdx: number; status: 'pending' | 'confirmed' | 'disputed'; hash: string }>;
  myTurn: { roundId: string; idx: number; dueDate: string; potKobo: number; collectedKobo: number } | null;
}

export function getMemberPage() {
  return api<MemberPageData>('/api/member/me');
}

export function confirmEvent(eventId: string, note?: string) {
  return api<{ event: { id: string; hash: string } }>(`/api/events/${eventId}/confirm`, {
    method: 'POST',
    body: JSON.stringify(note ? { note } : {}),
  });
}

export function disputeEvent(eventId: string, note: string) {
  return api<{ event: { id: string; hash: string } }>(`/api/events/${eventId}/dispute`, {
    method: 'POST',
    body: JSON.stringify({ note }),
  });
}

export interface DemoSession {
  circleId: string;
  memberName: string;
  memberLink: string;
  roundIdx: number | null;
}

export function openDemoSession() {
  return api<DemoSession>('/api/demo/session', { method: 'POST' });
}

export function addMember(circleId: string, body: { name: string; phone?: string }) {
  return api<{ member: { id: string; name: string; payoutPosition: number }; link: string }>(`/api/circles/${circleId}/members`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function regenerateInvite(memberId: string) {
  return api<{ link: string; memberId: string; name: string }>(`/api/members/${memberId}/invite`, { method: 'POST' });
}

export function recordPayout(roundId: string, body: { amountKobo?: number; note?: string } = {}) {
  return api<{ event: { id: string; hash: string } }>(`/api/rounds/${roundId}/payout`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}
