import { useEffect, useState } from 'react';
import { api } from './api';

type BootstrapState = 'working' | 'ready' | 'error';

/** Exchanges ?admin=<token> for a session cookie once, then cleans the URL. */
export function useAdminBootstrap(circleId: string | undefined): { state: BootstrapState; error: string | null } {
  const [state, setState] = useState<BootstrapState>('working');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!circleId) return;
    const url = new URL(window.location.href);
    const token = url.searchParams.get('admin');
    if (!token) {
      setState('ready');
      return;
    }
    api<{ ok: boolean }>('/api/auth/admin', { method: 'POST', body: JSON.stringify({ token }) })
      .then(() => {
        url.searchParams.delete('admin');
        window.history.replaceState({}, '', url.toString());
        setState('ready');
      })
      .catch((e: Error) => {
        setError(e.message);
        setState('error');
      });
  }, [circleId]);

  return { state, error };
}

/** Exchanges the /m/:token invite link for a member session. */
export function useMemberBootstrap(token: string | undefined): { state: BootstrapState; error: string | null } {
  const [state, setState] = useState<BootstrapState>('working');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setState('error');
      setError('This link is incomplete');
      return;
    }
    api<{ ok: boolean }>('/api/auth/member', { method: 'POST', body: JSON.stringify({ token }) })
      .then(() => setState('ready'))
      .catch((e: Error) => {
        setError(e.message);
        setState('error');
      });
  }, [token]);

  return { state, error };
}
