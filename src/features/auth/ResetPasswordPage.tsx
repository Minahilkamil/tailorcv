import { useState } from 'react';
import { Field } from '../../components/Field';
import { useToast } from '../../components/Toast';
import { apiFetch } from '../../lib/api';

function useToken() {
  const params = new URLSearchParams(window.location.search);
  return params.get('token') ?? '';
}

export function ResetPasswordPage() {
  const token = useToken();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const mismatch = confirm.length > 0 && password !== confirm;
  const tooShort = password.length > 0 && password.length < 8;

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      await apiFetch<{ message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, new_password: password }),
      });
      setDone(true);
      toast.success('Password updated.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
      setBusy(false);
    }
  };

  if (done) {
    return (
      <main className="welcome">
        <div className="card">
          <h2>Password reset</h2>
          <p className="hint">Your password has been updated. You can now sign in.</p>
          <div className="row">
            <a className="btn" href="/">
              Sign in
            </a>
          </div>
        </div>
      </main>
    );
  }

  if (!token) {
    return (
      <main className="welcome">
        <div className="card">
          <h2>Invalid reset link</h2>
          <p className="hint">This link is missing the reset token. Please request a new one.</p>
          <div className="row">
            <a className="btn" href="/forgot-password">
              Request a new link
            </a>
          </div>
        </div>
      </main>
    );
  }

  const valid = password.length >= 8 && password === confirm && !busy;

  return (
    <main className="welcome">
      <div className="card">
        <h2>Set a new password</h2>
        <p className="hint">Choose a new password of at least 8 characters.</p>
        <Field label="New password">
          <input
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && valid && submit()}
            autoFocus
          />
        </Field>
        {tooShort && <p className="error">Password must be at least 8 characters.</p>}
        <Field label="Confirm new password">
          <input
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && valid && submit()}
          />
        </Field>
        {mismatch && <p className="error">Passwords do not match.</p>}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="row">
          <button className="btn" disabled={!valid} onClick={submit}>
            {busy ? 'Please wait…' : 'Reset password'}
          </button>
        </div>
      </div>
    </main>
  );
}
