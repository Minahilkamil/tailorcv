import { useState } from 'react';
import { Field } from '../../components/Field';
import { PasswordField, PasswordStrength } from '../../components/PasswordField';
import { useToast } from '../../components/Toast';

interface Props {
  onSubmit: (mode: 'login' | 'register', email: string, password: string) => Promise<void>;
  onDemo: () => void;
}

const REPO_URL: string | undefined = import.meta.env.VITE_REPO_URL;

export function AuthPage({ onSubmit, onDemo }: Props) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const isRegister = mode === 'register';
  const mismatch = isRegister && confirm.length > 0 && password !== confirm;
  const canSubmit = !!email && !!password && (!isRegister || password === confirm) && !busy;

  const submit = async () => {
    if (!canSubmit) return;
    setBusy(true);
    setError('');
    try {
      await onSubmit(mode, email, password);
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Something went wrong.';
      setError(message);
      toast.error(message);
      setBusy(false);
    }
  };

  return (
    <main className="welcome">
      <div className="landing">
        <section className="pitch">
          <h1 className="logo">TailorCV</h1>
          <h2>Paste a job ad. Get a CV built for it.</h2>
          <ul>
            <li>Write your facts once. For every job, the tool picks the projects and bullets that fit.</li>
            <li>It shows what the job wants that your profile cannot back up, so you apply where you can win.</li>
            <li>The AI only reads the job ad. It never writes your CV, so it cannot invent a skill.</li>
            <li>Tracks every application, drafts your email, and gives you a public page to share.</li>
          </ul>
          <div className="row">
            <button className="btn" onClick={onDemo}>
              Try the demo (no account)
            </button>
            {REPO_URL && (
              <a className="btn ghost linkbtn" href={REPO_URL} target="_blank" rel="noopener noreferrer">
                View the source code
              </a>
            )}
          </div>
          <p className="hint">The demo uses sample data and keeps everything in your browser tab.</p>
        </section>

        <div className="card">
          <h2>{mode === 'login' ? 'Sign in' : 'Create your account'}</h2>
          <p className="hint">Your profile, applications and drafts are saved to your account, so they are there on any device.</p>
          <Field label="Email">
            <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <PasswordField
            label={isRegister ? 'Password (at least 8 characters)' : 'Password'}
            value={password}
            onChange={setPassword}
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            onEnter={() => canSubmit && submit()}
          />
          {isRegister && <PasswordStrength password={password} />}
          {isRegister && (
            <PasswordField
              label="Confirm password"
              value={confirm}
              onChange={setConfirm}
              autoComplete="new-password"
              onEnter={() => canSubmit && submit()}
            />
          )}
          {mismatch && <p className="error">Passwords do not match.</p>}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <div className="row">
            <button className="btn" disabled={!canSubmit} onClick={submit}>
              {busy ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}
            </button>
            <button
              className="btn ghost"
              onClick={() => {
                setMode(isRegister ? 'login' : 'register');
                setConfirm('');
                setError('');
              }}
            >
              {isRegister ? 'I already have an account' : 'I need an account'}
            </button>
          </div>
          {mode === 'login' && (
            <p className="hint" style={{ marginTop: 12 }}>
              <a className="linklike" href="/forgot-password">
                Forgot password?
              </a>
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
