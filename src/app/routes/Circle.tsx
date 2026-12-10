import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { formatDateLagos } from '@/shared/dates';
import { formatNaira } from '@/shared/money';
import { getLedger, listProposals, type DemoSession } from '../lib/api';
import { useAdminBootstrap } from '../lib/session';
import { LedgerSheet } from '../components/LedgerSheet';
import { Nav, CircleTabs } from '../components/Nav';
import { Seal } from '../components/Seal';

export default function Circle() {
  const { id = '' } = useParams();
  const location = useLocation();
  const { state, error } = useAdminBootstrap(id);
  const enabled = state === 'ready';
  const ledger = useQuery({ queryKey: ['ledger', id], queryFn: () => getLedger(id), enabled });
  const proposals = useQuery({ queryKey: ['proposals', id], queryFn: () => listProposals(id), enabled });
  const [showTour, setShowTour] = useState(new URLSearchParams(location.search).get('tour') === '1');

  const demo = useMemo<DemoSession | null>(() => {
    try {
      return JSON.parse(sessionStorage.getItem('iwe:demo') ?? 'null') as DemoSession | null;
    } catch {
      return null;
    }
  }, []);

  const c = ledger.data?.circle;
  const waiting = proposals.data?.proposals.length ?? 0;

  return (
    <>
      <Nav>
        <Link to="/new" className="text-link">New book</Link>
      </Nav>
      <main className="shell page">
        {state === 'error' && (
          <div className="sheet link-error">
            <p className="micro">Link problem</p>
            <h2 className="serif">This link is not valid.</h2>
            <p className="link-error-text">{error} It may have expired, or a newer invite link replaced it.</p>
            <div className="hero-actions">
              <Link to="/demo" className="stamp-btn stamp-btn--stamp stamp-anchor">Open the demo</Link>
              <Link to="/" className="text-link">Home</Link>
            </div>
          </div>
        )}
        {state === 'working' && <p className="empty-note mono">Opening your book…</p>}

        {ledger.data && (
          <>
            <header className="circle-head">
              <div className="circle-head-main">
                <p className="micro">
                  Books / {c?.isDemo ? 'Demo circle' : 'Your circle'}
                </p>
                <h1 className="serif page-title">{c?.name}</h1>
                <p className="mono page-sub">
                  {formatNaira(c?.contributionKobo ?? 0)} · {c?.frequency} · {ledger.data.members.length} members · started{' '}
                  {formatDateLagos(c?.startDate)}
                </p>
                <Link to={`/c/${id}/statement`} className="text-link statement-link">Printable statement</Link>
              </div>
              <Seal valid={ledger.data.chain.valid} length={ledger.data.chain.length} brokenAt={ledger.data.chain.brokenAt} />
            </header>

            <CircleTabs circleId={id} />

            {showTour && (
              <aside className="tour-strip">
                <div className="tour-head">
                  <span className="micro">Judge tour · 4 steps</span>
                  <button className="text-link" onClick={() => setShowTour(false)}>Dismiss</button>
                </div>
                <ol className="tour-steps">
                  <li>
                    <Link to={`/c/${id}/tray`} className="tour-step-title">1 · Read the evidence</Link>
                    <span>Paste the demo chat in the tray, press Read.</span>
                  </li>
                  <li>
                    <Link to={`/c/${id}/tray`} className="tour-step-title">2 · Stamp an entry</Link>
                    <span>Confirm a matched payment - it enters the chain.</span>
                  </li>
                  <li>
                    {demo?.memberLink ? <Link to={demo.memberLink} className="tour-step-title">3 · Both sides</Link> : <span className="tour-step-title">3 · Both sides</span>}
                    <span>{demo?.memberName ?? 'The receiver'} confirms what actually arrived.</span>
                  </li>
                  <li>
                    <Link to={`/v/${id}`} className="tour-step-title">4 · Verify the seal</Link>
                    <span>Download the proof and run the offline verifier.</span>
                  </li>
                </ol>
              </aside>
            )}

            {waiting > 0 && (
              <Link to={`/c/${id}/tray`} className="needs-you">
                <span className="micro">Needs you</span>
                <span>{waiting} read {waiting === 1 ? 'entry' : 'entries'} waiting for your stamp →</span>
              </Link>
            )}

            <LedgerSheet rounds={ledger.data.rounds} entries={ledger.data.entries} />
            <p className="micro book-foot">No money passes through Iwe · receiver-confirmed entries · sealed chain</p>
          </>
        )}
        {ledger.isLoading && state === 'ready' && (
          <div className="skeleton-sheet" aria-hidden="true">
            <div className="skeleton-line skeleton-line--short" />
            <div className="skeleton-line" />
            <div className="skeleton-line" />
            <div className="skeleton-line skeleton-line--mid" />
          </div>
        )}
        {ledger.isError && <p className="form-error mono" role="alert">{(ledger.error as Error).message}</p>}
      </main>
    </>
  );
}
