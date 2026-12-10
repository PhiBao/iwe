import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatNaira, parseNaira } from '@/shared/money';
import { createCircleRequest, type CreateCircleResponse } from '../lib/api';
import { Nav } from '../components/Nav';
import { Stamp } from '../components/Stamp';

interface MemberDraft {
  name: string;
  phone: string;
}

export default function NewCircle() {
  const [name, setName] = useState('');
  const [contribution, setContribution] = useState('20000');
  const [frequency, setFrequency] = useState<'weekly' | 'monthly'>('monthly');
  const [rotationMode, setRotationMode] = useState<'fixed' | 'draw'>('fixed');
  const [members, setMembers] = useState<MemberDraft[]>([
    { name: '', phone: '' },
    { name: '', phone: '' },
  ]);
  const [created, setCreated] = useState<CreateCircleResponse | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const contributionKobo = parseNaira(contribution);
  const validMembers = members.filter((m) => m.name.trim().length >= 2);
  const canSubmit =
    name.trim().length >= 2 && contributionKobo !== null && contributionKobo > 0 && validMembers.length >= 2;

  const mutation = useMutation({ mutationFn: createCircleRequest, onSuccess: setCreated });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit || contributionKobo === null) return;
    mutation.mutate({
      name: name.trim(),
      contributionKobo,
      frequency,
      rotationMode,
      members: validMembers.map((m) => ({ name: m.name.trim(), ...(m.phone.trim() ? { phone: m.phone.trim() } : {}) })),
    });
  }

  async function copy(link: string) {
    await navigator.clipboard.writeText(link);
    setCopied(link);
    setTimeout(() => setCopied(null), 1500);
  }

  function setMember(i: number, patch: Partial<MemberDraft>) {
    setMembers((ms) => ms.map((m, idx) => (idx === i ? { ...m, ...patch } : m)));
  }

  return (
    <>
      <Nav>
        <Link to="/" className="text-link">
          Back
        </Link>
      </Nav>
      <main className="shell page">
        {!created ? (
          <form className="sheet form-sheet" onSubmit={submit} noValidate>
            <p className="micro">Zura Hack · Beta Edition</p>
            <h1 className="serif form-title double-rule">Open a new book</h1>

            <label className="field">
              <span className="field-label micro">Circle name</span>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ilorin Market Ajo" maxLength={80} />
            </label>

            <div className="field-row">
              <label className="field">
                <span className="field-label micro">Contribution</span>
                <span className="money-input">
                  <span className="money-prefix mono">₦</span>
                  <input className="input mono" value={contribution} onChange={(e) => setContribution(e.target.value)} inputMode="decimal" />
                </span>
                {contributionKobo !== null && contributionKobo > 0 && (
                  <span className="field-hint mono">{formatNaira(contributionKobo)}</span>
                )}
              </label>
              <div className="field">
                <span className="field-label micro">Rhythm</span>
                <div className="segmented" role="group" aria-label="Contribution rhythm">
                  {(['weekly', 'monthly'] as const).map((f) => (
                    <button key={f} type="button" aria-pressed={frequency === f} onClick={() => setFrequency(f)} className="segmented-item mono">
                      {f}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="field">
              <span className="field-label micro">Members · in this order</span>
              <div className="member-rows">
                {members.map((m, i) => (
                  <div className="member-row" key={i}>
                    <span className="member-index mono">#{i + 1}</span>
                    <input className="input" value={m.name} onChange={(e) => setMember(i, { name: e.target.value })} placeholder="Member name" maxLength={60} />
                    <input className="input input-phone mono" value={m.phone} onChange={(e) => setMember(i, { phone: e.target.value })} placeholder="Phone (optional)" maxLength={20} />
                    {members.length > 2 && (
                      <button type="button" className="icon-btn" aria-label={`Remove member ${i + 1}`} onClick={() => setMembers((ms) => ms.filter((_, idx) => idx !== i))}>
                        ×
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <button type="button" className="text-link add-member" onClick={() => setMembers((ms) => [...ms, { name: '', phone: '' }])} disabled={members.length >= 20}>
                + Add member
              </button>
            </div>

            <div className="field">
              <span className="field-label micro">Payout order</span>
              <div className="segmented" role="group" aria-label="Payout order">
                <button type="button" aria-pressed={rotationMode === 'fixed'} onClick={() => setRotationMode('fixed')} className="segmented-item">
                  In this order
                </button>
                <button type="button" aria-pressed={rotationMode === 'draw'} onClick={() => setRotationMode('draw')} className="segmented-item">
                  Draw at random
                </button>
              </div>
              {rotationMode === 'draw' && <span className="field-hint mono">A seed is drawn and recorded so the shuffle can be checked.</span>}
            </div>

            {mutation.isError && <p className="form-error mono">{(mutation.error as Error).message}</p>}

            <div className="form-actions">
              <Stamp type="submit" disabled={!canSubmit || mutation.isPending}>
                {mutation.isPending ? 'Opening…' : 'Open the book'}
              </Stamp>
              <span className="field-hint mono">{validMembers.length} members · {contributionKobo ? formatNaira(contributionKobo) : '₦0.00'} each</span>
            </div>
          </form>
        ) : (
          <section className="sheet slip">
            <p className="micro">Tear-off slip</p>
            <h1 className="serif slip-title">Your book is open.</h1>
            <p className="slip-warning">Keep this slip. It is your key to the book - anyone with a link can act as that person.</p>

            <div className="link-block">
              <span className="field-label micro">You (owner)</span>
              <div className="link-row">
                <code className="link-code mono">{created.adminLink}</code>
                <button className="text-link" onClick={() => copy(created.adminLink)}>{copied === created.adminLink ? 'Copied' : 'Copy'}</button>
              </div>
            </div>

            <div className="link-block">
              <span className="field-label micro">Members</span>
              {created.invites.map((i) => (
                <div className="link-row" key={i.memberId}>
                  <span className="link-name">{i.name}</span>
                  <code className="link-code mono">{i.link}</code>
                  <button className="text-link" onClick={() => copy(i.link)}>{copied === i.link ? 'Copied' : 'Copy'}</button>
                </div>
              ))}
            </div>

            <div className="form-actions">
              <Link className="stamp-btn stamp-btn--stamp stamp-anchor" to={`/c/${created.circleId}`}>
                Go to the book
              </Link>
            </div>
          </section>
        )}
      </main>
    </>
  );
}
