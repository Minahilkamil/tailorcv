import { useState } from 'react';
import { useAuth } from './features/auth/useAuth';
import { AuthPage } from './features/auth/AuthPage';
import { ForgotPasswordPage } from './features/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './features/auth/ResetPasswordPage';
import { MigrationGate } from './features/auth/MigrationGate';
import { startDemo, exitDemo } from './features/demo/demo';
import { PublicProfilePage } from './features/share/PublicProfilePage';
import { matchPublicPath } from './features/share/publicPath';
import { Workspace } from './Workspace';
import { Loading } from './components/Loading';
import { useToast } from './components/Toast';
import { isDemo } from './lib/mode';

export default function App() {
  // A public page (/u/name) needs no login, so it is decided before any account logic runs.
  const slug = matchPublicPath(window.location.pathname);
  if (slug) return <PublicProfilePage slug={slug} />;

  const path = window.location.pathname;
  if (path === '/forgot-password') return <ForgotPasswordPage />;
  if (path === '/reset-password') return <ResetPasswordPage />;

  return <AuthedApp />;
}

function AuthedApp() {
  const { state, authenticate, logout, retry } = useAuth();
  const [demo, setDemo] = useState(isDemo());
  const toast = useToast();

  const onSubmit = async (mode: 'login' | 'register', email: string, password: string) => {
    await authenticate(mode, email, password);
    toast.success(mode === 'login' ? 'Welcome back!' : 'Account created. Welcome to TailorCV!');
  };

  if (demo) {
    return (
      <Workspace
        email="Demo"
        demo
        onLogout={() => {
          exitDemo();
          setDemo(false);
        }}
      />
    );
  }

  if (state.status === 'loading') return <Loading />;

  if (state.status === 'unreachable') {
    return (
      <main className="welcome">
        <div className="card">
          <h2>Cannot reach the server</h2>
          <p className="hint">Start the backend (see backend/README.md), then try again.</p>
          <div className="row">
            <button className="btn" onClick={retry}>
              Try again
            </button>
            <button
              className="btn ghost"
              onClick={() => {
                startDemo();
                setDemo(true);
              }}
            >
              Try the demo instead
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (state.status === 'out') {
    return (
      <AuthPage
        onSubmit={onSubmit}
        onDemo={() => {
          startDemo();
          setDemo(true);
        }}
      />
    );
  }

  // key={email}: signing in as someone else must never reuse the previous user's loaded state.
  return (
    <MigrationGate key={state.email}>
      <Workspace email={state.email} onLogout={logout} />
    </MigrationGate>
  );
}
