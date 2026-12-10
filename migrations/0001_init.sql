-- Iwe initial schema. Amounts are integer kobo. Dates are ISO-8601 UTC strings.

CREATE TABLE circles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  contribution_kobo INTEGER NOT NULL CHECK (contribution_kobo > 0),
  frequency TEXT NOT NULL CHECK (frequency IN ('weekly', 'monthly')),
  rotation_mode TEXT NOT NULL CHECK (rotation_mode IN ('fixed', 'draw')),
  draw_seed TEXT,
  start_date TEXT NOT NULL,
  admin_token_hash TEXT NOT NULL,
  chain_head TEXT NOT NULL,
  chain_length INTEGER NOT NULL DEFAULT 0,
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE members (
  id TEXT PRIMARY KEY,
  circle_id TEXT NOT NULL REFERENCES circles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT,
  aliases_json TEXT NOT NULL DEFAULT '[]',
  payout_position INTEGER NOT NULL,
  invite_token_hash TEXT NOT NULL,
  joined_at TEXT,
  created_at TEXT NOT NULL,
  UNIQUE (circle_id, payout_position)
);
CREATE INDEX idx_members_circle ON members(circle_id);

CREATE TABLE rounds (
  id TEXT PRIMARY KEY,
  circle_id TEXT NOT NULL REFERENCES circles(id) ON DELETE CASCADE,
  idx INTEGER NOT NULL,
  due_date TEXT NOT NULL,
  beneficiary_member_id TEXT NOT NULL REFERENCES members(id),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'settled')),
  UNIQUE (circle_id, idx)
);

CREATE TABLE evidence (
  id TEXT PRIMARY KEY,
  circle_id TEXT NOT NULL REFERENCES circles(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('text', 'image')),
  source TEXT NOT NULL CHECK (source IN ('chat', 'receipt', 'manual')),
  sha256 TEXT NOT NULL,
  r2_key TEXT,
  text_content TEXT,
  mime TEXT,
  uploaded_by_member_id TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX idx_evidence_circle ON evidence(circle_id);

CREATE TABLE proposals (
  id TEXT PRIMARY KEY,
  circle_id TEXT NOT NULL REFERENCES circles(id) ON DELETE CASCADE,
  evidence_id TEXT NOT NULL REFERENCES evidence(id) ON DELETE CASCADE,
  raw_member_name TEXT,
  amount_kobo INTEGER,
  paid_at TEXT,
  bank TEXT,
  reference TEXT,
  transfer_status TEXT NOT NULL DEFAULT 'unknown',
  confidence REAL NOT NULL DEFAULT 0,
  source_quote TEXT NOT NULL DEFAULT '',
  matched_member_id TEXT,
  matched_round_id TEXT,
  match_kind TEXT NOT NULL DEFAULT 'unassigned',
  anomaly_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed', 'accepted', 'rejected')),
  created_at TEXT NOT NULL
);
CREATE INDEX idx_proposals_circle_status ON proposals(circle_id, status);

CREATE TABLE events (
  id TEXT PRIMARY KEY,
  circle_id TEXT NOT NULL REFERENCES circles(id) ON DELETE CASCADE,
  seq INTEGER NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('contribution', 'payout', 'adjustment', 'confirm', 'dispute')),
  payload_json TEXT NOT NULL,
  prev_hash TEXT NOT NULL,
  hash TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (circle_id, seq)
);

CREATE TABLE rate_limits (
  circle_id TEXT NOT NULL,
  day TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (circle_id, day)
);
