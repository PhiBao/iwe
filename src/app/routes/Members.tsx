import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { addMember, getLedger, regenerateInvite } from '../lib/api';
import { useAdminBootstrap } from '../lib/session';
import { MemberCard } from '../components/MemberCard';
import { CircleTabs, Nav } from '../components/Nav';
import { Stamp } from '../components/Stamp';

export default function Members() {
  const { id = '' } = useParams();
  const { state, error } = useAdminBootstrap(id);
  const qc = useQueryClient();
  const ledger = useQuery({ queryKey: ['ledger', id], queryFn: () => getLedger(id), enabled: state === 'ready' });
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [issued, setIssued] = useState<{ name: string; link: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const add = useMutation({
    mutationFn: () => addMember(id, { name: name.trim(), ...(phone.trim() ? { phone: phone.trim() } : {}) }),
    onSuccess: (data) => {
      setIssued({ name: data.member.name, link: data.link });
      setName('');
      setPhone('');
      qc.invalidateQueries({ queryKey: ['ledger', id] });
    },
  });
  const regen = useMutation({
    mutationFn: (memberId: string) => regenerateInvite(memberId),
    onSuccess: (data) => setIssued({ name: data.name, link: data.link }),
  });

  const counts = new Map<string, number>();
  for (const e of ledger.data?.entries ?? []) {
    if (e.memberId) counts.set(e.memberId, (counts.get(e.memberId) ?? 0) + 1);
  }

  async function copy() {
    if (!issued) return;
    await navigator.clipboard.writeText(`${window.location.origin}${issued.link}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <>
      <Nav>
        <Link to={`/c/${id}`} className="text-link">The book</Link>
      </Nav>
      <main className="shell page">
        {state === 'error' && <p className="form-error mono">{error}</p>}
        {ledger.data && (
          <>
            <header className="page-head">
              <p className="micro">Members</p>
              <h1 className="serif page-title">{ledger.data.circle.name}</h1>
            </header>
            <CircleTabs circleId={id} />

            {issued && (
              <div className="sheet invite-slip">
                <p className="micro">New invite link for {issued.name}</p>
                <div className="link-row">
                  <code className="link-code mono">{window.location.origin}{issued.link}</code>
                  <button className="text-link" onClick={copy}>{copied ? 'Copied' : 'Copy'}</button>
                </div>
                <p className="field-hint mono">Shown once. If it is lost, generate a new one - the old link stops working.</p>
              </div>
            )}

            {add.isError && <p className="form-error mono" role="alert">{(add.error as Error).message}</p>}
            {regen.isError && <p className="form-error mono" role="alert">{(regen.error as Error).message}</p>}

            <div className="member-grid">
              {ledger.data.members.map((m) => (
                <MemberCard
                  key={m.id}
                  member={m}
                  contributions={counts.get(m.id) ?? 0}
                  onNewLink={() => regen.mutate(m.id)}
                  busy={regen.isPending}
                />
              ))}
            </div>

            <section className="sheet add-member-sheet">
              <h2 className="tray-title double-rule">Add a member</h2>
              <div className="field-row">
                <label className="field">
                  <span className="field-label micro">Name</span>
                  <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ngozi Okafor" maxLength={60} />
                </label>
                <label className="field">
                  <span className="field-label micro">Phone (optional)</span>
                  <input className="input mono" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0801…" maxLength={20} />
                </label>
              </div>
              <div className="form-actions">
                <Stamp onClick={() => add.mutate()} disabled={add.isPending || name.trim().length < 2}>
                  {add.isPending ? 'Adding…' : 'Add member'}
                </Stamp>
              </div>
            </section>
          </>
        )}
      </main>
    </>
  );
}
