import { useCallback, useEffect, useState } from 'react';
import { ApiError, apiFetch, getToken, setToken } from '../../lib/api';

export type AuthState = { status: 'loading' } | { status: 'out' } | { status: 'unreachable' } | { status: 'in'; email: string };

interface TokenOut {
  access_token: string;
  email: string;
}

export function useAuth() {
  const [state, setState] = useState<AuthState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    if (!getToken()) {
      setState({ status: 'out' });
      return;
    }
    setState({ status: 'loading' });
    apiFetch<{ email: string }>('/api/auth/me')
      .then((u) => alive && setState({ status: 'in', email: u.email }))
      .catch((e) => {
        if (!alive) return;
        setState(e instanceof ApiError && e.status === 0 ? { status: 'unreachable' } : { status: 'out' });
      });
    return () => {
      alive = false;
    };
  }, [attempt]);

  useEffect(() => {
    const onLogout = () => setState({ status: 'out' });
    window.addEventListener('tailorcv:logout', onLogout);
    return () => window.removeEventListener('tailorcv:logout', onLogout);
  }, []);

  /** Throws ApiError with a readable message when it fails. */
  const authenticate = useCallback(async (mode: 'login' | 'register', email: string, password: string) => {
    const res = await apiFetch<TokenOut>(`/api/auth/${mode}`, { method: 'POST', body: JSON.stringify({ email, password }) });
    setToken(res.access_token);
    setState({ status: 'in', email: res.email });
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setState({ status: 'out' });
  }, []);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  return { state, authenticate, logout, retry };
}
