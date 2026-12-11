import { useEffect, useState } from 'react';
import { useProfile } from './features/profile/useProfile';
import { ProfilePage } from './features/profile/ProfilePage';
import { CvPage } from './features/cv/CvPage';
import { Welcome } from './features/profile/Welcome';
import { TrackerPage } from './features/tracker/TrackerPage';
import { WritePage } from './features/write/WritePage';
import { useAnswers } from './features/write/useAnswers';
import { useApplications } from './features/tracker/useApplications';
import { useCvs } from './features/cv/useCvs';
import { isFollowUpDue } from './features/tracker/logic';
import { todayISO } from './lib/dates';
import { Loading } from './components/Loading';
import { ConfirmDialog } from './components/ConfirmDialog';
import { useToast } from './components/Toast';
import { SharePage } from './features/share/SharePage';
import { AccountPage } from './features/account/AccountPage';

type Page = 'profile' | 'cv' | 'tracker' | 'write' | 'share' | 'account';

interface Props {
  email: string;
  onLogout: () => void;
  /** Demo mode: sample data kept in this browser tab, nothing sent to the server. */
  demo?: boolean;
}

export function Workspace({ email, onLogout, demo = false }: Props) {
  const api = useProfile();
  const tracker = useApplications();
  const answers = useAnswers();
  const cvs = useCvs();
  const [page, setPage] = useState<Page>('profile');
  const [saveError, setSaveError] = useState('');
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const toast = useToast();

  useEffect(() => {
    const onError = (e: Event) => {
      const message = (e as CustomEvent<string>).detail || 'Save failed.';
      setSaveError(message);
      toast.error(message);
    };
    const onOk = () => setSaveError('');
    window.addEventListener('tailorcv:save-error', onError);
    window.addEventListener('tailorcv:save-ok', onOk);
    return () => {
      window.removeEventListener('tailorcv:save-error', onError);
      window.removeEventListener('tailorcv:save-ok', onOk);
    };
  }, [toast]);

  if (api.loadError || tracker.loadError || answers.loadError || cvs.loadError) {
    return (
      <main className="welcome">
        <div className="card">
          <h2>Could not load your data</h2>
          <p className="hint">The server did not answer. Check that the backend is running, then try again. Nothing was changed.</p>
          <div className="row">
            <button className="btn" onClick={() => window.location.reload()}>
              Try again
            </button>
            <button className="btn ghost" onClick={onLogout}>
              Sign out
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (!api.loaded || !tracker.loaded || !answers.loaded || !cvs.loaded) return <Loading />;
  if (!api.profile) return <Welcome onStart={api.replace} onLogout={onLogout} />;
  const profile = api.profile;
  const dueCount = tracker.apps.filter((a) => isFollowUpDue(a, todayISO())).length;

  return (
    <>
      <header className="appnav no-print">
        <strong className="logo">TailorCV</strong>
        <nav aria-label="Main">
          <button className={page === 'profile' ? 'tab active' : 'tab'} onClick={() => setPage('profile')}>
            Profile
          </button>
          <button className={page === 'cv' ? 'tab active' : 'tab'} onClick={() => setPage('cv')}>
            CV
          </button>
          <button className={page === 'tracker' ? 'tab active' : 'tab'} onClick={() => setPage('tracker')}>
            Tracker
            {dueCount > 0 && (
              <span className="badge" aria-label={`${dueCount} follow-ups due`}>
                {dueCount}
              </span>
            )}
          </button>
          <button className={page === 'write' ? 'tab active' : 'tab'} onClick={() => setPage('write')}>
            Write
          </button>
          {!demo && (
            <button className={page === 'share' ? 'tab active' : 'tab'} onClick={() => setPage('share')}>
              Share
            </button>
          )}
          {!demo && (
            <button className={page === 'account' ? 'tab active' : 'tab'} onClick={() => setPage('account')}>
              Account
            </button>
          )}
        </nav>
        <div className="who">
          {demo ? <span className="demo-pill">Demo mode</span> : <span className="muted">{email}</span>}
          <button className="tab" onClick={() => (demo ? onLogout() : setConfirmSignOut(true))}>
            {demo ? 'Exit demo' : 'Sign out'}
          </button>
        </div>
      </header>
      {demo && (
        <p className="demobanner no-print" role="status">
          You are in the demo: sample data, kept only in this browser tab. Everything works except AI and the public page.{' '}
          <button className="linklike" onClick={onLogout}>
            Exit and create a free account to save your own
          </button>
        </p>
      )}
      {saveError && (
        <p className="savebanner no-print" role="alert">
          Changes are not being saved: {saveError} They will be retried on your next edit.
        </p>
      )}
      {page === 'profile' && <ProfilePage profile={profile} status={api.status} update={api.update} replace={api.replace} reset={api.reset} />}
      {page === 'cv' && <CvPage profile={profile} cvs={cvs} onSaveApplication={tracker.add} onOpenTracker={() => setPage('tracker')} />}
      {page === 'write' && (
        <WritePage apps={tracker.apps} answers={answers.answers} setAnswers={answers.setAnswers} updateApp={tracker.update} name={profile.personal.fullName} />
      )}
      {page === 'share' && !demo && <SharePage profile={profile} />}
      {page === 'account' && !demo && <AccountPage email={email} onLogout={onLogout} />}
      {page === 'tracker' && <TrackerPage apps={tracker.apps} update={tracker.update} setStatus={tracker.setStatus} remove={tracker.remove} />}
      <ConfirmDialog
        open={confirmSignOut}
        title="Sign out?"
        confirmLabel="Sign out"
        onCancel={() => setConfirmSignOut(false)}
        onConfirm={() => {
          setConfirmSignOut(false);
          toast.info('You have been signed out.');
          onLogout();
        }}
      >
        You will need to sign in again to access your saved CVs.
      </ConfirmDialog>
    </>
  );
}
