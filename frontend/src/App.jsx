import { AuthPage } from './features/auth/AuthPage.jsx';
import { useAuth } from './hooks/useAuth.js';

const ROLE_LABELS = {
  AUDITOR: 'Auditor',
  CONTRIBUTOR: 'Contribuidor',
};

export function App() {
  const { user, status, notice, signIn, signUp, signOut } = useAuth();

  if (status === 'loading') {
    return (
      <main className="auth-layout">
        <section className="card auth-card" aria-busy="true">
          <h1>ProofChain</h1>
          <p className="muted">A verificar sessão...</p>
        </section>
      </main>
    );
  }

  if (status !== 'authenticated' || !user) {
    return <AuthPage notice={notice} onSignIn={signIn} onSignUp={signUp} />;
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div>
            <strong className="brand-title">ProofChain</strong>
          </div>
          <div className="topbar-user">
            <span>
              {user.name}{' '}
              <span className="badge badge-role">{ROLE_LABELS[user.role] || user.role}</span>
            </span>
            <button type="button" className="btn btn-secondary" onClick={signOut}>
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="container">
        <section className="card">
          <h2>Sessão ativa</h2>
          <p className="muted">
            Autenticado como {user.name} ({user.email}).
          </p>
        </section>
      </main>
    </div>
  );
}
