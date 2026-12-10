import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { getLedger } from '../lib/api';
import { useAdminBootstrap } from '../lib/session';
import { MemberCard } from '../components/MemberCard';
import { CircleTabs, Nav } from '../components/Nav';

export default function Members() {
  const { id = '' } = useParams();
  const { state, error } = useAdminBootstrap(id);
  const ledger = useQuery({ queryKey: ['ledger', id], queryFn: () => getLedger(id), enabled: state === 'ready' });

  const counts = new Map<string, number>();
  for (const e of ledger.data?.entries ?? []) {
    if (e.memberId) counts.set(e.memberId, (counts.get(e.memberId) ?? 0) + 1);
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
            <div className="member-grid">
              {ledger.data.members.map((m) => (
                <MemberCard key={m.id} member={m} contributions={counts.get(m.id) ?? 0} />
              ))}
            </div>
          </>
        )}
      </main>
    </>
  );
}
