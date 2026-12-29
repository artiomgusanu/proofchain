import { useCallback, useEffect, useState } from 'react';
import { fetchDocuments } from '../../api/documents.js';
import { ChainView } from '../chain/ChainView.jsx';
import { UploadForm } from './UploadForm.jsx';

const STATUS_LABELS = {
  PENDING: 'Pendente',
  REGISTERED: 'Registado',
  APPROVED: 'Aprovado',
  REJECTED: 'Rejeitado',
  COMPROMISED: 'Comprometido',
};

export function DocumentsPage({ user }) {
  const [documents, setDocuments] = useState(null);
  const [error, setError] = useState(null);
  const [selectedId, setSelectedId] = useState(null);

  const loadDocuments = useCallback(async () => {
    try {
      setDocuments(await fetchDocuments());
      setError(null);
    } catch (err) {
      setError(err);
    }
  }, []);

  // Pede a lista de 3 em 3 segundos, porque o worker muda o estado sem avisar a página.
  useEffect(() => {
    loadDocuments();
    const timer = setInterval(loadDocuments, 3000);
    return () => clearInterval(timer);
  }, [loadDocuments]);

  function handleSent(document) {
    setSelectedId(document.id);
    loadDocuments();
  }

  const selected = documents?.find((document) => document.id === selectedId);

  return (
    <>
      {user.role === 'CONTRIBUTOR' && <UploadForm onSent={handleSent} />}

      <section className="card">
        <h2>Documentos</h2>

        {error && (
          <div className="alert alert-error" role="alert">
            <strong>{error.title}:</strong> {error.detail}
          </div>
        )}
        {!documents && !error && <p className="muted">A carregar documentos...</p>}
        {documents?.length === 0 && <p className="muted">Ainda não há documentos.</p>}

        {documents?.length > 0 && (
          <ul className="version-list">
            {documents.map((document) => {
              const [version] = document.versions;
              return (
                <li key={document.id} className="version-row">
                  <div className="version-info">
                    <strong>{document.name}</strong>
                    <span className="muted">{version.fileName}</span>
                    <span className={`badge badge-status-${version.status.toLowerCase()}`}>
                      {STATUS_LABELS[version.status]}
                    </span>
                  </div>
                  <div className="version-actions">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      disabled={document.id === selectedId}
                      onClick={() => setSelectedId(document.id)}
                    >
                      Ver cadeia
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Quando o estado muda, a key muda e o React volta a carregar a cadeia. */}
      {selected && (
        <ChainView
          key={`${selected.id}-${selected.versions[0].status}`}
          documentId={selected.id}
          user={user}
        />
      )}
    </>
  );
}
