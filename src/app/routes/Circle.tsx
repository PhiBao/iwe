import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { formatDateLagos } from '@/shared/dates';
import { formatNaira } from '@/shared/money';
import { getLedger, listProposals } from '../lib/api';
import { useAdminBootstrap } from '../lib/session';
import { LedgerSheet } from '../components/LedgerSheet';
import { Nav, CircleTabs } from '../components/Nav';
import { Seal } from '../components/Seal';

export default function Circle() {
  const { id = '' } = useParams();
  const { state, error } = useAdminBootstrap(id);
  const enabled = state === 'ready';
  const ledger = useQuery({ queryKey: ['ledger', id], queryFn: () => getLedger(id), enabled });
  const proposals = useQuery({ queryKey: ['proposals', id], queryFn: () => listProposals(id), enabled });

  const c = ledger.data?.circle;
  const waiting = proposals.data?.proposals.length ?? 0;

  return (
    <>
      <Nav>
        <Link to="/new" className="text-link">New book</Link>
      </Nav>
      <main className="shell page">
        {state === 'error' && <p className="form-error mono">{error}</p>}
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

            {waiting > 0 && (
              <Link to={`/c/${id}/tray`} className="needs-you">
                <span className="micro">Needs you</span>
                <span>{waiting} read {waiting === 1 ? 'entry' : 'entries'} waiting for your stamp →</span>
              </Link>
            )}

            <LedgerSheet rounds={ledger.data.rounds} entries={ledger.data.entries} />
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
