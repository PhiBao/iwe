import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { formatDateLagos } from '@/shared/dates';
import { formatNaira } from '@/shared/money';
import { getLedger } from '../lib/api';
import { useAdminBootstrap } from '../lib/session';
import { Seal } from '../components/Seal';
import '../styles/print.css';

export default function Statement() {
  const { id = '' } = useParams();
  const { state, error } = useAdminBootstrap(id);
  const ledger = useQuery({ queryKey: ['ledger', id], queryFn: () => getLedger(id), enabled: state === 'ready' });
  const data = ledger.data;

  return (
    <main className="statement">
      <div className="statement-toolbar no-print">
        <Link to={`/c/${id}`} className="text-link">Back to the book</Link>
        <button className="stamp-btn" onClick={() => window.print()}>Print / save as PDF</button>
      </div>
      {state === 'error' && <p className="form-error mono">{error}</p>}
      {data && (
        <>
          <header className="statement-head">
            <div>
              <p className="micro">Iwe · ajo statement</p>
              <h1 className="serif">{data.circle.name}</h1>
              <p className="mono statement-sub">
                {formatNaira(data.circle.contributionKobo)} · {data.circle.frequency} · {data.members.length} members ·
                started {formatDateLagos(data.circle.startDate)}
              </p>
            </div>
            <Seal valid={data.chain.valid} length={data.chain.length} brokenAt={data.chain.brokenAt} compact />
          </header>

          <section className="statement-meta mono">
            <span>generated {new Date().toISOString()}</span>
            <span>head {data.chain.head}</span>
            <span>verify {typeof window !== 'undefined' ? window.location.origin : ''}/v/{id}</span>
          </section>

          <table className="statement-table">
            <thead>
              <tr>
                <th>seq</th>
                <th>date</th>
                <th>round</th>
                <th>member</th>
                <th>type</th>
                <th>amount</th>
                <th>status</th>
                <th>confirmed by</th>
                <th>hash</th>
              </tr>
            </thead>
            <tbody>
              {data.entries.map((e) => (
                <tr key={e.id}>
                  <td className="mono">{e.seq}</td>
                  <td className="mono">{formatDateLagos(e.paidAt ?? e.createdAt)}</td>
                  <td className="mono">{e.roundIdx ?? '—'}</td>
                  <td>{e.memberName ?? '—'}</td>
                  <td className="mono">{e.type}</td>
                  <td className="mono amount">{e.amountKobo !== null ? formatNaira(e.amountKobo) : '—'}</td>
                  <td className="mono">{e.status}</td>
                  <td className="mono">
                    {e.decidedByMemberName
                      ? `${e.decidedByMemberName} · ${e.decidedAt ? formatDateLagos(e.decidedAt) : ''}`
                      : '—'}
                  </td>
                  <td className="mono hash">{e.hash.slice(0, 12)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <footer className="statement-foot">
            <p>
              This statement is generated from the Iwe book. Every row is part of an append-only SHA-256 hash chain;
              the head hash above commits to all rows in order. Anyone can recompute it from the public proof at
              /v/{id}.
            </p>
            <p className="mono">No money passes through Iwe. Iwe keeps the record, not the pot.</p>
          </footer>
        </>
      )}
    </main>
  );
}
