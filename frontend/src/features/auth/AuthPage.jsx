import { useState } from 'react';

export function AuthPage({ notice, onSignIn, onSignUp }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  function switchMode(nextMode) {
    setMode(nextMode);
    setError(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (mode === 'login') {
        await onSignIn({ email, password });
      } else {
        await onSignUp({ name, email, password });
      }
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-layout">
      <section className="card auth-card">
        <div className="auth-brand">
          <h1>ProofChain</h1>
          <p className="muted">
            Prova quem enviou, aprovou e verificou cada ficheiro, e mostra onde alguém o alterou.
          </p>
        </div>

        <div className="tabs" role="tablist" aria-label="Autenticação">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`tab ${mode === 'login' ? 'tab-active' : ''}`}
            onClick={() => switchMode('login')}
          >
            Entrar
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={`tab ${mode === 'register' ? 'tab-active' : ''}`}
            onClick={() => switchMode('register')}
          >
            Criar conta
          </button>
        </div>

        {notice && (
          <div className="alert alert-info" role="status">
            {notice}
          </div>
        )}

        {error && (
          <div className="alert alert-error" role="alert">
            <strong>{error.title || 'Erro'}:</strong> {error.detail || error.message}
            {Array.isArray(error.errors) && error.errors.length > 0 && (
              <ul className="error-list">
                {error.errors.map((item, idx) => (
                  <li key={`${item.field}-${idx}`}>{item.message}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="stack">
          {mode === 'register' && (
            <label className="field">
              <span>Nome</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex.: Marta Reis"
                required
                minLength={2}
                autoComplete="name"
              />
            </label>
          )}

          <label className="field">
            <span>Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nome@proofchain.test"
              required
              autoComplete="email"
            />
          </label>

          <label className="field">
            <span>Palavra-passe</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'register' ? 'Mínimo 8 caracteres' : '••••••••'}
              required
              minLength={mode === 'register' ? 8 : 1}
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
            />
          </label>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting
              ? mode === 'login'
                ? 'A entrar...'
                : 'A criar conta...'
              : mode === 'login'
                ? 'Entrar'
                : 'Criar conta de contribuidor'}
          </button>
        </form>

        {mode === 'register' && (
          <p className="hint">
            As novas contas são criadas com o papel de <strong>Contribuidor</strong>.
          </p>
        )}
      </section>
    </main>
  );
}
