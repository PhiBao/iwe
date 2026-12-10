import type { EvidenceItem } from '../lib/api';
import { formatDateTimeLagos } from '@/shared/dates';
import { ChatIcon, ReceiptIcon, XIcon } from './icons';

export function EvidenceTray({
  items,
  canDelete,
  onDelete,
  onRead,
  readBusy,
}: {
  items: EvidenceItem[];
  canDelete: boolean;
  onDelete: (id: string) => void;
  onRead?: (id: string) => void;
  readBusy?: boolean;
}) {
  if (items.length === 0) {
    return <p className="empty-note">No evidence yet. Paste the group chat or drop a receipt above.</p>;
  }
  return (
    <ul className="evidence-list">
      {items.map((item) => (
        <li key={item.id} className="evidence-stub">
          <span className="evidence-icon">{item.kind === 'image' ? <ReceiptIcon /> : <ChatIcon />}</span>
          <div className="evidence-main">
            <span className="evidence-source mono">
              {item.source} · {item.kind}
            </span>
            <span className="evidence-meta mono">
              {formatDateTimeLagos(item.created_at)} · sha {item.sha256.slice(0, 10)}
            </span>
          </div>
          {item.kind === 'image' && (
            <a className="text-link" href={`/api/evidence/${item.id}/file`} target="_blank" rel="noreferrer">
              View
            </a>
          )}
          {onRead && (
            <button className="text-link" onClick={() => onRead(item.id)} disabled={readBusy}>
              Read
            </button>
          )}
          {canDelete && (
            <button className="icon-btn" aria-label="Delete evidence" onClick={() => onDelete(item.id)}>
              <XIcon />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
