import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { apiFetch } from '../../lib/api';
import { LOCAL_KEYS } from '../../lib/localKeys';
import { Loading } from '../../components/Loading';

const IGNORED = 'tailorcv:local-upload-ignored';
const kinds = Object.keys(LOCAL_KEYS) as (keyof typeof LOCAL_KEYS)[];

const hasLocalData = () => {
  try {
    return kinds.some((k) => localStorage.getItem(LOCAL_KEYS[k]));
  } catch {
    return false;
  }
};

/**
 * Before accounts existed, data lived in this browser. If a brand-new account is empty and
 * old browser data exists, ask once whether to upload it. Never automatic: on a shared computer
 * it could put someone else's data into your account.
 */
export function MigrationGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<'checking' | 'ask' | 'done'>('checking');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!hasLocalData() || localStorage.getItem(IGNORED)) return alive && setState('done');
      try {
        const cloud = await apiFetch<{ data: unknown | null }>('/api/documents/profile');
        if (alive) setState(cloud.data === null ? 'ask' : 'done');
      } catch {
        if (alive) setState('done'); // the workspace shows its own "cannot reach server" screen
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const upload = async () => {
    setBusy(true);
    setError('');
    try {
      for (const k of kinds) {
        const raw = localStorage.getItem(LOCAL_KEYS[k]);
        if (raw) await apiFetch(`/api/documents/${k}`, { method: 'PUT', body: JSON.stringify({ data: JSON.parse(raw) }) });
      }
      kinds.forEach((k) => localStorage.removeItem(LOCAL_KEYS[k])); // only after everything uploaded
      setState('done');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed.');
      setBusy(false);
    }
  };

  if (state === 'checking') return <Loading />;
  if (state === 'done') return <>{children}</>;

  return (
    <main className="welcome">
      <div className="card">
        <h2>Found data saved in this browser</h2>
        <p className="hint">
          Your profile, applications or answers from before accounts are still in this browser. Upload them to this account? Only do this if the data is yours.
        </p>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="row">
          <button className="btn" disabled={busy} onClick={upload}>
            {busy ? 'Uploading…' : 'Upload to my account'}
          </button>
          <button
            className="btn ghost"
            disabled={busy}
            onClick={() => {
              localStorage.setItem(IGNORED, '1');
              setState('done');
            }}
          >
            Start fresh
          </button>
        </div>
      </div>
    </main>
  );
}
