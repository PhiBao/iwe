import { formatDateLagos } from '@/shared/dates';
import { formatNaira } from '@/shared/money';
import type { LedgerEntry } from '../lib/api';
import { StampMark } from './Stamp';

const toneByStatus = {
  confirmed: 'brass',
  pending: 'ink',
  disputed: 'oxblood',
  recorded: 'leaf',
} as const;

export function EntryRow({ entry }: { entry: LedgerEntry }) {
  return (
    <div className="entry-row">
      <span className="entry-date mono">{formatDateLagos(entry.paidAt ?? entry.createdAt)}</span>
      <span className="entry-member">{entry.memberName ?? 'Member'}</span>
      <span className="entry-type mono">{entry.type}</span>
      <span className="entry-amount mono">{entry.amountKobo !== null ? formatNaira(entry.amountKobo) : '—'}</span>
      <span className="entry-status">
        <StampMark tone={toneByStatus[entry.status]}>{entry.status}</StampMark>
      </span>
      <span className="entry-proof mono" title={entry.evidenceSha256 ?? 'no evidence attached'}>
        {entry.evidenceSha256 ? `rcpt ${entry.evidenceSha256.slice(0, 6)}` : 'no receipt'}
      </span>
    </div>
  );
}
