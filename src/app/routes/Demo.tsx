import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { openDemoSession } from '../lib/api';

/** Opens the labeled demo book as its owner so a judge needs no links. */
export default function Demo() {
  const navigate = useNavigate();
  const session = useQuery({ queryKey: ['demo', 'session'], queryFn: openDemoSession, staleTime: 0, retry: 0 });

  useEffect(() => {
    if (session.data) {
      sessionStorage.setItem('iwe:demo', JSON.stringify(session.data));
      navigate(`/c/${session.data.circleId}?tour=1`, { replace: true });
    }
  }, [session.data, navigate]);

  return (
    <main className="shell page">
      <p className="micro">Demo</p>
      {session.isLoading && <p className="empty-note mono">Opening the demo book…</p>}
      {session.isError && (
        <div className="inline-error" role="alert">
          <p className="form-error mono">{(session.error as Error).message}</p>
        </div>
      )}
    </main>
  );
}
