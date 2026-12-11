import { useState } from 'react';
import { PasswordField, PasswordStrength } from '../../components/PasswordField';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { useToast } from '../../components/Toast';
import { apiFetch } from '../../lib/api';

interface Props {
  email: string;
  onLogout: () => void;
}

/** Account settings for a signed-in user: change password and delete the account. */
export function AccountPage({ email, onLogout }: Props) {
  const toast = useToast();

  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [pwError, setPwError] = useState('');
  const [pwBusy, setPwBusy] = useState(false);

  const mismatch = confirm.length > 0 && next !== confirm;
  const tooShort = next.length > 0 && next.length < 8;
  const canChange = !!current && next.length >= 8 && next === confirm && !pwBusy;

  const changePassword = async () => {
    if (!canChange) return;
    setPwBusy(true);
    setPwError('');
    try {
      await apiFetch<{ message: string }>('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ current_password: current, new_password: next }),
      });
      setCurrent('');
      setNext('');
      setConfirm('');
      toast.success('Password updated.');
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Something went wrong.';
      setPwError(message);
      toast.error(message);
    } finally {
      setPwBusy(false);
    }
  };

  const [typed, setTyped] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [delError, setDelError] = useState('');
  const [delBusy, setDelBusy] = useState(false);

  const deleteAccount = async () => {
    setDelBusy(true);
    setDelError('');
    try {
      await apiFetch<{ message: string }>('/api/auth/account', {
        method: 'DELETE',
        body: JSON.stringify({ password: typed }),
      });
      setConfirmOpen(false);
      toast.success('Your account has been deleted.');
      onLogout();
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Something went wrong.';
      setConfirmOpen(false);
      setDelError(message);
      toast.error(message);
      setDelBusy(false);
    }
  };

  return (
    <main className="main">
      <div className="topbar">
        <div>
          <h1>Account</h1>
          <p className="hint">Signed in as {email}.</p>
        </div>
      </div>

      <section className="card" aria-labelledby="change-pw-heading">
        <h2 id="change-pw-heading">Change password</h2>
        <p className="hint">Enter your current password, then choose a new one of at least 8 characters.</p>
        <PasswordField label="Current password" value={current} onChange={setCurrent} autoComplete="current-password" autoFocus />
        <PasswordField label="New password" value={next} onChange={setNext} autoComplete="new-password" />
        {tooShort && <p className="error">Password must be at least 8 characters.</p>}
        <PasswordStrength password={next} />
        <PasswordField
          label="Confirm new password"
          value={confirm}
          onChange={setConfirm}
          autoComplete="new-password"
          onEnter={() => canChange && changePassword()}
        />
        {mismatch && <p className="error">Passwords do not match.</p>}
        {pwError && (
          <p className="error" role="alert">
            {pwError}
          </p>
        )}
        <div className="row">
          <button className="btn" disabled={!canChange} onClick={changePassword}>
            {pwBusy ? 'Please wait…' : 'Update password'}
          </button>
        </div>
      </section>

      <section className="card danger-zone" aria-labelledby="delete-heading">
        <h2 id="delete-heading">Delete account</h2>
        <p className="hint">This permanently deletes your profile, CVs, tracker, letters and public page. This cannot be undone.</p>
        <PasswordField label="Type your password to delete" value={typed} onChange={setTyped} autoComplete="current-password" />
        <p className="hint">Type your password, or the word DELETE, then confirm.</p>
        {delError && (
          <p className="error" role="alert">
            {delError}
          </p>
        )}
        <div className="row">
          <button className="btn danger" disabled={!typed || delBusy} onClick={() => setConfirmOpen(true)}>
            Delete account
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete your account?"
        confirmLabel="Delete my account"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={deleteAccount}
      >
        This permanently removes your account and all of your data. This cannot be undone.
      </ConfirmDialog>
    </main>
  );
}
