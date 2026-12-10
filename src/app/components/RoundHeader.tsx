import { formatDateLagos } from '@/shared/dates';
import { formatNaira } from '@/shared/money';
import type { LedgerRound } from '../lib/api';

export function RoundHeader({ round }: { round: LedgerRound }) {
  const paid = round.paidMemberIds.length;
  const total = paid + round.pendingMemberIds.length;
  return (
    <header className="round-head">
      <div>
        <p className="micro">
          Round {round.idx} · due {formatDateLagos(round.dueDate)}
        </p>
        <h3 className="round-beneficiary serif">{round.beneficiaryName} collects</h3>
      </div>
      <div className="round-numbers mono">
        <span>{formatNaira(round.potKobo)} pot</span>
        <span>{formatNaira(round.confirmedKobo)} received</span>
        {round.collectedKobo > 0 && <span className="round-collected">collected {formatNaira(round.collectedKobo)}</span>}
        <span className="round-progress">{paid}/{total}</span>
        <span className={`chip ${round.settled ? 'chip--successful' : 'chip--medium'}`}>
          {round.settled ? 'settled' : 'open'}
        </span>
      </div>
    </header>
  );
}
