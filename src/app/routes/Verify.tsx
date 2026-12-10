import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { formatDateTimeLagos } from '@/shared/dates';
import { formatNaira } from '@/shared/money';
import { api } from '../lib/api';
import { Seal } from '../components/Seal';

interface PublicPage {
  circle: { id: string; name: string; isDemo: boolean; startDate: string };
  members: Array<{ name: string; position: number }>;
  rounds: Array<{ idx: number; dueDate: string; beneficiaryName: string }>;
  events: Array<{
    seq: number;
    type: string;
    when: string;
    amountKobo: number | null;
    memberName: string | null;
    roundIdx: number | null;
    status: string | null;
    note: string | null;
    hash: string;
  }>;
  chain: { head: string; length: number; valid: boolean; brokenAt: number | null };
}

function getPublicPage(id: string) {
  return api<PublicPage>(`/api/public/circles/${id}`);
}

export default function Verify() {
  const { id = '' } = useParams();
  const page = useQuery({ queryKey: ['public', id], queryFn: () => getPublicPage(id) });
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  async function downloadProof() {
    setDownloading(true);
    try {
      const proof = await api<unknown>(`/api/public/circles/${id}/proof`);
      const blob = new Blob([JSON.stringify(proof, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `iwe-proof-${id}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  }

  async function copyCommand() {
    await navigator.clipboard.writeText(`node scripts/verify.mjs iwe-proof-${id}.json`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <main className="shell verify-page">
      <p className="micro">
        <Link to="/" className="plain-link">Iwe</Link> · public record
      </p>
      {page.isError && <p className="form-error mono">{(page.error as Error).message}</p>}
      {page.data && (
        <>
          <header className="verify-head">
            <div>
              <h1 className="serif page-title">{page.data.circle.name}</h1>
              <p className="mono page-sub">
                {page.data.members.length} members · {page.data.chain.length} chained entries
              </p>
            </div>
            <Seal valid={page.data.chain.valid} length={page.data.chain.length} brokenAt={page.data.chain.brokenAt} />
          </header>

          <p className="verify-head-hash mono">
            head {page.data.chain.head}
          </p>

          <div className="verify-actions">
            <button className="stamp-btn" onClick={downloadProof} disabled={downloading}>
              {downloading ? 'Preparing…' : 'Download proof JSON'}
            </button>
            <button className="text-link" onClick={copyCommand}>
              {copied ? 'Copied' : 'Copy verify command'}
            </button>
          </div>

          <section className="sheet verify-sheet">
            <h2 className="tray-title double-rule">Entries</h2>
            <div className="verify-table">
              <div className="verify-row verify-row--head mono">
                <span>seq</span><span>type</span><span>when</span><span>who</span><span>amount</span><span>status</span><span>hash</span>
              </div>
              {page.data.events.length === 0 && <p className="empty-note">No entries have been sealed yet.</p>}
              {page.data.events.map((e) => (
                <div className="verify-row mono" key={e.seq}>
                  <span>{e.seq}</span>
                  <span>{e.type}</span>
                  <span>{formatDateTimeLagos(e.when)}</span>
                  <span>{e.memberName ?? '—'}</span>
                  <span>{e.amountKobo !== null ? formatNaira(e.amountKobo) : '—'}</span>
                  <span>{e.status ?? '—'}</span>
                  <span className="verify-hash">{e.hash.slice(0, 12)}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="verify-explain">
            <div>
              <h2 className="micro">What this proves</h2>
              <p>
                The entries above existed in this exact order and have not been edited since the head hash was known.
                Anyone can recompute it from the downloaded proof without trusting Iwe or the circle.
              </p>
            </div>
            <div>
              <h2 className="micro">What it does not prove</h2>
              <p>
                It does not prove that a bank transfer actually happened - Iwe never touches your money or your bank.
                It records the evidence and the confirmations the circle supplied. An operator with full database
                access could rebuild the chain; members keep the head hash they saw to catch that.
              </p>
            </div>
          </section>

          <section className="seal-explainer">
            <h2 className="micro">How the seal works</h2>
            <ol className="seal-steps">
              <li>
                <span className="mono">01</span>
                Each accepted entry is hashed together with the entry before it.
              </li>
              <li>
                <span className="mono">02</span>
                The head hash commits to the whole history, in order.
              </li>
              <li>
                <span className="mono">03</span>
                Anyone can recompute it from the proof - no need to trust us.
              </li>
            </ol>
          </section>
        </>
      )}
    </main>
  );
}
