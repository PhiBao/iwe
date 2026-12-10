import { useState } from 'react';
import type { LedgerEntry, LedgerRound } from '../lib/api';
import { EntryRow } from './EntryRow';
import { RoundHeader } from './RoundHeader';

export function LedgerSheet({ rounds, entries }: { rounds: LedgerRound[]; entries: LedgerEntry[] }) {
  const [showAll, setShowAll] = useState(false);
  const unassigned = entries.filter((e) => !e.roundId);
  const hasEntries = (id: string) => entries.some((e) => e.roundId === id);
  const firstEmpty = rounds.find((r) => !hasEntries(r.id));
  const visible = showAll ? rounds : rounds.filter((r) => hasEntries(r.id) || r.id === firstEmpty?.id);
  const hidden = rounds.length - visible.length;

  return (
    <div className="ledger">
      {visible.map((round) => {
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
      {hidden > 0 && (
        <button className="text-link ledger-more" onClick={() => setShowAll(true)}>
          Show {hidden} upcoming {hidden === 1 ? 'round' : 'rounds'}
        </button>
      )}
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
