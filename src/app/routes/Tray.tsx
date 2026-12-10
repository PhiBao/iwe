import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  addTextEvidence,
  deleteEvidence,
  getCircle,
  listEvidence,
  uploadEvidence,
} from '../lib/api';
import { useAdminBootstrap } from '../lib/session';
import { EvidenceTray } from '../components/EvidenceTray';
import { Nav } from '../components/Nav';
import { Stamp } from '../components/Stamp';

export default function Tray() {
  const { id = '' } = useParams();
  const { state, error: bootstrapError } = useAdminBootstrap(id);
  const qc = useQueryClient();
  const [text, setText] = useState('');
  const [source, setSource] = useState<'chat' | 'receipt' | 'manual'>('chat');
  const fileRef = useRef<HTMLInputElement>(null);

  const circle = useQuery({ queryKey: ['circle', id], queryFn: () => getCircle(id), enabled: state === 'ready' });
  const evidence = useQuery({ queryKey: ['evidence', id], queryFn: () => listEvidence(id), enabled: state === 'ready' });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['evidence', id] });
  };
  const addText = useMutation({
    mutationFn: () => addTextEvidence(id, text, source),
    onSuccess: () => {
      setText('');
      invalidate();
    },
  });
  const upload = useMutation({
    mutationFn: (file: File) => uploadEvidence(id, file),
    onSuccess: () => {
      if (fileRef.current) fileRef.current.value = '';
      invalidate();
    },
  });
  const remove = useMutation({ mutationFn: (evidenceId: string) => deleteEvidence(evidenceId), onSuccess: invalidate });

  const isAdmin = Boolean(circle.data);
  const busy = addText.isPending || upload.isPending;

  return (
    <>
      <Nav>
        <Link to={`/c/${id}`} className="text-link">
          The book
        </Link>
      </Nav>
      <main className="shell page">
        <header className="page-head">
          <p className="micro">Evidence tray</p>
          <h1 className="serif page-title">{circle.data?.circle.name ?? 'Your book'}</h1>
        </header>

        {state === 'error' && <p className="form-error mono">{bootstrapError}</p>}
        {state === 'working' && <p className="empty-note mono">Opening your book…</p>}

        {state === 'ready' && (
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
                <div className="field">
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
                </div>
              </div>
              {(addText.isError || upload.isError) && (
                <p className="form-error mono">{((addText.error ?? upload.error) as Error).message}</p>
              )}
              <div className="form-actions">
                <Stamp onClick={() => addText.mutate()} disabled={busy || text.trim().length === 0}>
                  {addText.isPending ? 'Adding…' : 'Add evidence'}
                </Stamp>
              </div>
            </section>

            <section className="sheet tray-panel">
              <h2 className="tray-title double-rule">In the tray</h2>
              {evidence.isLoading && <p className="empty-note mono">Loading…</p>}
              {evidence.isError && <p className="form-error mono">{(evidence.error as Error).message}</p>}
              {evidence.data && (
                <EvidenceTray
                  items={evidence.data.evidence}
                  canDelete={isAdmin}
                  onDelete={(evidenceId) => remove.mutate(evidenceId)}
                />
              )}
            </section>
          </div>
        )}
      </main>
    </>
  );
}
