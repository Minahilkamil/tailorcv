import { useRef, useState } from 'react';
import type { Profile } from '../../types/profile';
import { createEmptyProfile } from '../../data/emptyProfile';
import { createSampleProfile } from '../../data/sampleProfile';
import { importProfile } from '../../lib/profileIO';
import { isDemo } from '../../lib/mode';

export function Welcome({ onStart, onLogout }: { onStart: (p: Profile) => void; onLogout?: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');

  const onImport = async (file?: File) => {
    if (!file) return;
    try {
      onStart(await importProfile(file));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Import failed.');
    }
  };

  return (
    <main className="welcome">
      <div className="card">
        <h1 className="logo">TailorCV</h1>
        <h2>Paste a job description. Get a CV built for it.</h2>
        <p className="hint">
          You write your facts once in a master profile. For each job, TailorCV picks the most relevant projects and bullets from it. It never invents
          anything. {isDemo() ? 'Your data stays in this browser.' : 'Your data is saved to your account.'}
        </p>
        <div className="row">
          <button className="btn" onClick={() => onStart(createEmptyProfile())}>
            Start from scratch
          </button>
          <button className="btn ghost" onClick={() => onStart(createSampleProfile())}>
            Explore with sample data
          </button>
          <button className="btn ghost" onClick={() => fileRef.current?.click()}>
            Import my profile (JSON)
          </button>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => onImport(e.target.files?.[0])} />
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {onLogout && (
          <p className="hint" style={{ marginTop: 16 }}>
            <button className="linklike" onClick={onLogout}>
              Sign out
            </button>
          </p>
        )}
      </div>
    </main>
  );
}
