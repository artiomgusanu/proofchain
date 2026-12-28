import { useState } from 'react';
import { AuthPage } from './features/auth/AuthPage.jsx';
import { ChainView } from './features/chain/ChainView.jsx';
import { useAuth } from './hooks/useAuth.js';

const ROLE_LABELS = {
  AUDITOR: 'Auditor',
  CONTRIBUTOR: 'Contribuidor',
};

function readInitialDocumentId() {
  const params = new URLSearchParams(window.location.search);
  return params.get('documentId') || '';
}

export function App() {
  const { user, status, notice, signIn, signUp, signOut } = useAuth();
  const [documentInput, setDocumentInput] = useState(readInitialDocumentId);
  const [selectedDocumentId, setSelectedDocumentId] = useState(readInitialDocumentId);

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

  function handleInspectDocument(event) {
    event.preventDefault();
    const cleaned = documentInput.trim();
    setSelectedDocumentId(cleaned);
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

      <main className="container stack-lg">
        <section className="card">
          <form onSubmit={handleInspectDocument} className="lookup-form">
            <label className="field lookup-field">
              <span>Consultar cadeia por identificador do documento</span>
              <input
                type="number"
                min={1}
                value={documentInput}
                onChange={(e) => setDocumentInput(e.target.value)}
                placeholder="Ex.: 1"
              />
            </label>
            <button type="submit" className="btn btn-primary">
              Ver cadeia
            </button>
          </form>
        </section>

        <ChainView documentId={selectedDocumentId} user={user} />
      </main>
    </div>
  );
}
