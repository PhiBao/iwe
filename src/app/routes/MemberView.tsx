import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { formatNaira } from '@/shared/money';
import { formatDateLagos } from '@/shared/dates';
import { confirmEvent, disputeEvent, getMemberPage, recordPayout } from '../lib/api';
import { useMemberBootstrap } from '../lib/session';
import { Stamp } from '../components/Stamp';

export default function MemberView() {
  const { token = '' } = useParams();
  const { state, error } = useMemberBootstrap(token);
  const qc = useQueryClient();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [disputing, setDisputing] = useState<string | null>(null);

  const page = useQuery({ queryKey: ['member', 'me'], queryFn: getMemberPage, enabled: state === 'ready' });
  const invalidate = () => qc.invalidateQueries({ queryKey: ['member', 'me'] });
  const confirm = useMutation({ mutationFn: (eventId: string) => confirmEvent(eventId), onSuccess: invalidate });
  const dispute = useMutation({
    mutationFn: ({ eventId, note }: { eventId: string; note: string }) => disputeEvent(eventId, note),
    onSuccess: () => {
      setDisputing(null);
      invalidate();
    },
  });
  const payout = useMutation({ mutationFn: (roundId: string) => recordPayout(roundId), onSuccess: invalidate });

  return (
    <main className="shell member-page">
      <p className="micro">
        <Link to="/" className="plain-link">Iwe</Link> · your page
      </p>
      {state === 'error' && (
        <div className="sheet link-error">
          <p className="micro">Link problem</p>
          <h2 className="serif">This link is not valid.</h2>
          <p className="link-error-text">
            {error} It may have expired, or a newer invite link replaced it.
          </p>
          <div className="hero-actions">
            <Link to="/demo" className="stamp-btn stamp-btn--stamp stamp-anchor">Open the demo</Link>
            <Link to="/" className="text-link">Home</Link>
          </div>
        </div>
      )}
      {state === 'working' && <p className="empty-note mono">Opening your page…</p>}

      {page.data && (
        <>
          <header className="member-head">
            <h1 className="serif page-title">{page.data.member.name}</h1>
            <p className="mono page-sub">
              {page.data.circle.name} · position #{page.data.member.payoutPosition} · chain {page.data.circle.chainLength}
            </p>
          </header>

          {page.data.myTurn && (
            <section className="sheet turn-card">
              <p className="micro">Your turn</p>
              <p className="turn-title serif">
                Round {page.data.myTurn.idx} · {formatDateLagos(page.data.myTurn.dueDate)}
              </p>
              <p className="mono turn-pot">{formatNaira(page.data.myTurn.potKobo)} pot</p>
              {page.data.myTurn.collectedKobo > 0 ? (
                <p className="mono turn-collected">Recorded as collected · {formatNaira(page.data.myTurn.collectedKobo)}</p>
              ) : (
                <div className="proposal-actions">
                  <Stamp onClick={() => payout.mutate(page.data!.myTurn!.roundId)} disabled={payout.isPending}>
                    {payout.isPending ? 'Recording…' : 'I collected the pot'}
                  </Stamp>
                </div>
              )}
              {payout.isError && <p className="form-error mono" role="alert">{(payout.error as Error).message}</p>}
            </section>
          )}

          <section className="member-section">
            <h2 className="tray-title double-rule">Waiting for you</h2>
            {page.data.waiting.length === 0 && <p className="empty-note">No wahala - nothing needs you right now.</p>}
            {page.data.waiting.map((w) => (
              <article key={w.eventId} className="sheet confirm-card">
                <p className="confirm-line">
                  <strong>{w.payerName}</strong> says they paid you <span className="mono">{formatNaira(w.amountKobo)}</span>
                  {w.paidAt ? ` on ${formatDateLagos(w.paidAt)}` : ''} · round {w.roundIdx}
                </p>
                {w.evidenceSha256 && <p className="mono evidence-meta">evidence sha {w.evidenceSha256.slice(0, 12)}</p>}
                {w.evidenceId && (
                  <a className="text-link" href={`/api/evidence/${w.evidenceId}/file`} target="_blank" rel="noreferrer">
                    View receipt
                  </a>
                )}
                {confirm.isError && <p className="form-error mono">{(confirm.error as Error).message}</p>}
                {dispute.isError && <p className="form-error mono">{(dispute.error as Error).message}</p>}
                {disputing === w.eventId ? (
                  <div className="dispute-box">
                    <input
                      className="input"
                      placeholder="Why are you disputing? (required)"
                      value={notes[w.eventId] ?? ''}
                      onChange={(e) => setNotes((n) => ({ ...n, [w.eventId]: e.target.value }))}
                    />
                    <div className="proposal-actions">
                      <Stamp
                        tone="ink"
                        onClick={() => dispute.mutate({ eventId: w.eventId, note: notes[w.eventId] ?? '' })}
                        disabled={dispute.isPending || (notes[w.eventId] ?? '').trim().length < 3}
                      >
                        Send dispute
                      </Stamp>
                      <button className="text-link" onClick={() => setDisputing(null)}>Cancel</button>
                    </div>
                  </div>
                ) : (
                  <div className="proposal-actions">
                    <Stamp onClick={() => confirm.mutate(w.eventId)} disabled={confirm.isPending}>
                      Confirm I received it
                    </Stamp>
                    <button className="text-link" onClick={() => setDisputing(w.eventId)}>Dispute</button>
                  </div>
                )}
              </article>
            ))}
          </section>

          <section className="member-section">
            <h2 className="tray-title double-rule">Your contributions</h2>
            {page.data.myContributions.length === 0 && <p className="empty-note">Nothing recorded yet.</p>}
            <ul className="plain-list">
              {page.data.myContributions.map((m) => (
                <li key={m.eventId} className="plain-row">
                  <span className="mono">{formatNaira(m.amountKobo)}</span>
                  <span>round {m.roundIdx}</span>
                  <span className={`chip chip--${m.status === 'confirmed' ? 'successful' : m.status === 'disputed' ? 'failed' : 'medium'} mono`}>{m.status}</span>
                  <span className="mono evidence-meta">{m.hash.slice(0, 10)}</span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </main>
  );
}
