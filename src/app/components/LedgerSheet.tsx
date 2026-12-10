import type { LedgerEntry, LedgerRound } from '../lib/api';
import { EntryRow } from './EntryRow';
import { RoundHeader } from './RoundHeader';

export function LedgerSheet({ rounds, entries }: { rounds: LedgerRound[]; entries: LedgerEntry[] }) {
  const unassigned = entries.filter((e) => !e.roundId);
  return (
    <div className="ledger">
      {rounds.map((round) => {
        const rows = entries.filter((e) => e.roundId === round.id);
        return (
          <section key={round.id} className="ledger-round">
            <RoundHeader round={round} />
            <div className="ledger-rows">
              {rows.length === 0 && <p className="ledger-empty mono">No entries in this round yet.</p>}
              {rows.map((e) => (
                <EntryRow key={e.id} entry={e} />
              ))}
            </div>
          </section>
        );
      })}
      {unassigned.length > 0 && (
        <section className="ledger-round">
          <header className="round-head">
            <div>
              <p className="micro">Outside the rounds</p>
              <h3 className="round-beneficiary serif">Not yet in a round</h3>
            </div>
          </header>
          <div className="ledger-rows">
            {unassigned.map((e) => (
              <EntryRow key={e.id} entry={e} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
