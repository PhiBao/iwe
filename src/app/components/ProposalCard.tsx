import { useState } from 'react';
import { formatNaira, parseNaira } from '@/shared/money';
import { formatDateLagos } from '@/shared/dates';
import { ANOMALY_LABELS } from '@/shared/constants';
import type { ProposalItem } from '../lib/api';
import { Stamp } from './Stamp';

export function ProposalCard({
  proposal,
  members,
  rounds,
  busy,
  onAccept,
  onReject,
}: {
  proposal: ProposalItem;
  members: Array<{ id: string; name: string }>;
  rounds: Array<{ id: string; idx: number; dueDate: string }>;
  busy: boolean;
  onAccept: (v: { memberId: string; roundId: string; amountKobo: number }) => void;
  onReject: () => void;
}) {
  const [memberId, setMemberId] = useState(proposal.matchedMemberId ?? '');
  const [roundId, setRoundId] = useState(proposal.matchedRoundId ?? '');
  const [amount, setAmount] = useState(proposal.amountKobo !== null ? String(proposal.amountKobo / 100) : '');
  const badStatus = proposal.transferStatus === 'failed' || proposal.transferStatus === 'pending';
  const confidenceLabel = proposal.confidence >= 0.85 ? 'high' : proposal.confidence >= 0.6 ? 'medium' : 'low';
  const amountKobo = parseNaira(amount);

  return (
    <article className="proposal-card sheet">
      <header className="proposal-head">
        <span className={`chip chip--${confidenceLabel} mono`}>{confidenceLabel}</span>
        <span className={`chip chip--${proposal.transferStatus} mono`}>{proposal.transferStatus}</span>
        <span className="chip mono">{proposal.matchKind}</span>
      </header>

      {proposal.sourceQuote && <blockquote className="proposal-quote mono">“{proposal.sourceQuote}”</blockquote>}

      <dl className="proposal-fields mono">
        <div><dt>name</dt><dd>{proposal.rawMemberName ?? '—'}</dd></div>
        <div><dt>amount</dt><dd>{proposal.amountKobo !== null ? formatNaira(proposal.amountKobo) : '—'}</dd></div>
        <div><dt>date</dt><dd>{proposal.paidAt ? formatDateLagos(proposal.paidAt) : '—'}</dd></div>
        <div><dt>bank</dt><dd>{proposal.bank ?? '—'}</dd></div>
        <div><dt>ref</dt><dd>{proposal.reference ?? '—'}</dd></div>
      </dl>

      {proposal.anomalies.length > 0 && (
        <p className="proposal-flags mono">
          {proposal.anomalies.map((a) => ANOMALY_LABELS[a] ?? a).join(' · ')}
        </p>
      )}

      {badStatus ? (
        <p className="proposal-warning">
          This receipt says <strong>{proposal.transferStatus.toUpperCase()}</strong>. It can&apos;t count as paid.
        </p>
      ) : (
        <div className="proposal-assign">
          <label className="field">
            <span className="field-label micro">Member</span>
            <select className="input" value={memberId} onChange={(e) => setMemberId(e.target.value)}>
              <option value="">Choose…</option>
              {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </label>
          <label className="field">
            <span className="field-label micro">Round</span>
            <select className="input" value={roundId} onChange={(e) => setRoundId(e.target.value)}>
              <option value="">Choose…</option>
              {rounds.map((r) => <option key={r.id} value={r.id}>#{r.idx} · {formatDateLagos(r.dueDate)}</option>)}
            </select>
          </label>
          <label className="field">
            <span className="field-label micro">Amount (₦)</span>
            <input className="input mono" value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" />
          </label>
        </div>
      )}

      <footer className="proposal-actions">
        {!badStatus && (
          <Stamp
            onClick={() => amountKobo !== null && onAccept({ memberId, roundId, amountKobo })}
            disabled={busy || !memberId || !roundId || amountKobo === null}
          >
            Confirm entry
          </Stamp>
        )}
        <button className="text-link" onClick={onReject} disabled={busy}>
          Reject
        </button>
      </footer>
    </article>
  );
}
