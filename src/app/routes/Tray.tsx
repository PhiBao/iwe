import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  acceptProposal,
  addTextEvidence,
  deleteEvidence,
  getCircle,
  listEvidence,
  listProposals,
  readEvidence,
  rejectProposal,
  uploadEvidence,
} from '../lib/api';
import { useAdminBootstrap } from '../lib/session';
import { EvidenceTray } from '../components/EvidenceTray';
import { Nav } from '../components/Nav';
import { ProposalCard } from '../components/ProposalCard';
import { Stamp } from '../components/Stamp';

export default function Tray() {
  const { id = '' } = useParams();
  const { state, error: bootstrapError } = useAdminBootstrap(id);
  const qc = useQueryClient();
  const [text, setText] = useState('');
  const [source, setSource] = useState<'chat' | 'receipt' | 'manual'>('chat');
  const fileRef = useRef<HTMLInputElement>(null);

  const enabled = state === 'ready';
  const circle = useQuery({ queryKey: ['circle', id], queryFn: () => getCircle(id), enabled });
  const evidence = useQuery({ queryKey: ['evidence', id], queryFn: () => listEvidence(id), enabled });
  const proposals = useQuery({ queryKey: ['proposals', id], queryFn: () => listProposals(id), enabled });

  const invalidateAll = () => {
    qc.invalidateQueries({ queryKey: ['evidence', id] });
    qc.invalidateQueries({ queryKey: ['proposals', id] });
    qc.invalidateQueries({ queryKey: ['circle', id] });
  };

  const addText = useMutation({
    mutationFn: () => addTextEvidence(id, text, source),
    onSuccess: () => {
      setText('');
      qc.invalidateQueries({ queryKey: ['evidence', id] });
    },
  });
  const upload = useMutation({
    mutationFn: (file: File) => uploadEvidence(id, file),
    onSuccess: () => {
      if (fileRef.current) fileRef.current.value = '';
      qc.invalidateQueries({ queryKey: ['evidence', id] });
    },
  });
  const remove = useMutation({ mutationFn: (evidenceId: string) => deleteEvidence(evidenceId), onSuccess: invalidateAll });
  const read = useMutation({
    mutationFn: (evidenceId: string) => readEvidence(id, evidenceId),
    onSuccess: invalidateAll,
  });
  const accept = useMutation({
    mutationFn: ({ proposalId, ...body }: { proposalId: string; memberId: string; roundId: string; amountKobo: number }) =>
      acceptProposal(proposalId, body),
    onSuccess: invalidateAll,
  });
  const reject = useMutation({ mutationFn: (proposalId: string) => rejectProposal(proposalId), onSuccess: invalidateAll });

  const busy = addText.isPending || upload.isPending;
  const reviewBusy = accept.isPending || reject.isPending;

  return (
    <>
      <Nav>
        <Link to={`/c/${id}`} className="text-link">The book</Link>
      </Nav>
      <main className="shell page">
        <header className="page-head">
          <p className="micro">Evidence tray</p>
          <h1 className="serif page-title">{circle.data?.circle.name ?? 'Your book'}</h1>
          {circle.data && (
            <p className="mono page-sub">
              chain {circle.data.circle.chainLength} · head {circle.data.circle.chainHead.slice(0, 10)}
            </p>
          )}
        </header>

        {state === 'error' && <p className="form-error mono">{bootstrapError}</p>}
        {state === 'working' && <p className="empty-note mono">Opening your book…</p>}

        {enabled && (
          <>
            <div className="tray-grid">
              <section className="sheet tray-panel">
                <h2 className="tray-title double-rule">Add evidence</h2>
                <label className="field">
                  <span className="field-label micro">Paste chat or receipt text</span>
                  <textarea
                    className="input textarea mono"
                    rows={7}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder={'[06/10/2026, 09:40] Tunde: I don send my 20k now\n[06/10/2026, 09:41] Amina: Received, thank you'}
                  />
                </label>
                <div className="field-row">
                  <label className="field">
                    <span className="field-label micro">Source</span>
                    <select className="input" value={source} onChange={(e) => setSource(e.target.value as typeof source)}>
                      <option value="chat">Group chat</option>
                      <option value="receipt">Receipt text</option>
                      <option value="manual">Other</option>
                    </select>
                  </label>
                  <label className="field">
                    <span className="field-label micro">Receipt image</span>
                    <input
                      ref={fileRef}
                      className="input"
                      type="file"
                      accept="image/png,image/jpeg"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) upload.mutate(f);
                      }}
                    />
                    <span className="field-hint mono">PNG or JPEG · max 8 MB</span>
                  </label>
                </div>
                {(addText.isError || upload.isError) && (
                  <p className="form-error mono" role="alert">{((addText.error ?? upload.error) as Error).message}</p>
                )}
                <div className="form-actions">
                  <Stamp onClick={() => addText.mutate()} disabled={busy || text.trim().length === 0}>
                    {addText.isPending ? 'Adding…' : 'Add evidence'}
                  </Stamp>
                </div>
                <p className="field-hint mono privacy-note">
                  Stays in your book · account numbers are masked before the AI reads them · you can delete evidence any time.
                </p>
              </section>

              <section className="sheet tray-panel">
                <h2 className="tray-title double-rule">In the tray</h2>
                {evidence.isLoading && <p className="empty-note mono">Loading…</p>}
                {evidence.isError && <p className="form-error mono" role="alert">{(evidence.error as Error).message}</p>}
                {read.isError && (
                  <div className="inline-error" role="alert">
                    <p className="form-error mono">{(read.error as Error).message}</p>
                    <button className="text-link" onClick={() => read.mutate(read.variables as string)}>Try again</button>
                  </div>
                )}
                {evidence.data && (
                  <EvidenceTray
                    items={evidence.data.evidence}
                    canDelete={Boolean(circle.data)}
                    onDelete={(evidenceId) => remove.mutate(evidenceId)}
                    onRead={(evidenceId) => read.mutate(evidenceId)}
                    readBusy={read.isPending}
                  />
                )}
              </section>
            </div>

            <section className="proposals-section">
              <header className="page-head proposals-head">
                <p className="micro">Needs you</p>
                <h2 className="serif page-title-sm">Read by the book, waiting for your stamp</h2>
              </header>
              {(accept.isError || reject.isError) && (
                <p className="form-error mono" role="alert">{((accept.error ?? reject.error) as Error).message}</p>
              )}
              {proposals.data?.proposals.length === 0 && (
                <p className="empty-note">
                  Nothing waiting. Add evidence above and press <span className="mono">Read</span> - the book will do the rest.
                </p>
              )}
              <div className="proposal-list">
                {proposals.data?.proposals.map((p) => (
                  <ProposalCard
                    key={p.id}
                    proposal={p}
                    members={circle.data?.members ?? []}
                    rounds={circle.data?.rounds ?? []}
                    busy={reviewBusy}
                    onAccept={(v) => accept.mutate({ proposalId: p.id, ...v })}
                    onReject={() => reject.mutate(p.id)}
                  />
                ))}
              </div>
            </section>
          </>
        )}
      </main>
    </>
  );
}
