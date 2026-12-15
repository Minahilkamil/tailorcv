import { useState } from 'react';
import { Field } from '../../components/Field';
import { ApiError, apiFetch } from '../../lib/api';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      await apiFetch<{ message: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setSent(true);
    } catch (e) {
      setError(e instanceof ApiError && e.status === 429 ? 'Too many requests. Try again later.' : e instanceof Error ? e.message : 'Something went wrong.');
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <main className="welcome">
        <div className="card">
          <h2>Check your email</h2>
          <p className="hint">
            If that email is registered, we have sent a link to reset your password. The link works for 30 minutes.
          </p>
          <div className="row">
            <a className="btn" href="/">
              Back to sign in
            </a>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="welcome">
      <div className="card">
        <h2>Reset your password</h2>
        <p className="hint">Enter your email and we will send you a reset link.</p>
        <p className="hint">
          Password reset email is not enabled in this demo deployment. You can try the demo without an account, or create a new account.
        </p>
        <Field label="Email">
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && email && !busy && submit()}
            autoFocus
          />
        </Field>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="row">
          <button className="btn" disabled={busy || !email} onClick={submit}>
            {busy ? 'Please wait…' : 'Send reset link'}
          </button>
          <a className="btn ghost linkbtn" href="/">
            Back to sign in
          </a>
        </div>
      </div>
    </main>
  );
}
