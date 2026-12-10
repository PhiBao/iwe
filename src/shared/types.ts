export type Frequency = 'weekly' | 'monthly';
export type RotationMode = 'fixed' | 'draw';
export type TransferStatus = 'successful' | 'failed' | 'pending' | 'unknown';
export type EventType = 'contribution' | 'payout' | 'adjustment' | 'confirm' | 'dispute';
export type ProposalStatus = 'proposed' | 'accepted' | 'rejected';
export type MatchKind = 'exact' | 'partial' | 'unassigned' | 'duplicate';
export type ConfidenceLabel = 'high' | 'medium' | 'low';
export type SessionRole = 'admin' | 'member';

export interface Circle {
  id: string;
  name: string;
  contributionKobo: number;
  frequency: Frequency;
  rotationMode: RotationMode;
  drawSeed: string | null;
  startDate: string;
  chainHead: string;
  chainLength: number;
  isDemo: boolean;
  createdAt: string;
}

export interface Member {
  id: string;
  name: string;
  phone: string | null;
  payoutPosition: number;
  joinedAt: string | null;
}

export interface Round {
  id: string;
  idx: number;
  dueDate: string;
  beneficiaryMemberId: string;
  status: 'open' | 'settled';
}

export interface Proposal {
  id: string;
  evidenceId: string;
  rawMemberName: string | null;
  amountKobo: number | null;
  paidAt: string | null;
  bank: string | null;
  reference: string | null;
  transferStatus: TransferStatus;
  confidence: number;
  sourceQuote: string;
  matchedMemberId: string | null;
  matchedRoundId: string | null;
  matchKind: MatchKind;
  anomalies: string[];
  status: ProposalStatus;
  createdAt: string;
}

export interface ContributionPayload {
  memberId: string;
  roundId: string;
  amountKobo: number;
  paidAt: string;
  evidenceSha256: string;
  proposalId?: string;
  note?: string;
}

export interface ConfirmationPayload {
  refEventId: string;
  memberId: string;
  note?: string;
}

export interface PayoutPayload {
  memberId: string;
  roundId: string;
  amountKobo: number;
  paidAt: string;
  note?: string;
}

export interface AdjustmentPayload {
  memberId?: string;
  roundId?: string;
  amountKobo?: number;
  note: string;
}

export type EventPayload = ContributionPayload | ConfirmationPayload | PayoutPayload | AdjustmentPayload;

export interface EventRecord {
  id: string;
  seq: number;
  type: EventType;
  payload: EventPayload;
  payloadJson: string;
  prevHash: string;
  hash: string;
  createdAt: string;
}

export interface ChainState {
  head: string;
  length: number;
}

export interface VerifyResult {
  valid: boolean;
  brokenAt: number | null;
  reason?: string;
}

export interface ExtractedTransfer {
  memberNameRaw: string | null;
  amountKobo: number | null;
  paidAt: string | null;
  bank: string | null;
  reference: string | null;
  transferStatus: TransferStatus;
  direction: 'incoming' | 'outgoing' | 'unknown';
  confidence: number;
  sourceQuote: string;
}

export interface Session {
  role: SessionRole;
  circleId: string;
  memberId?: string;
  exp: number;
}
