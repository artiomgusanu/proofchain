import { useCallback, useEffect, useState } from 'react';
import {
  fetchDocumentChain,
  requestVersionVerification,
  submitVersionDecision,
} from '../../api/chain.js';

const EVENT_LABELS = {
  REGISTERED: 'Registado',
  APPROVED: 'Aprovado',
  REJECTED: 'Rejeitado',
  VERIFIED: 'Verificado',
  COMPROMISED: 'Comprometido',
};

const STATUS_LABELS = {
  PENDING: 'Pendente',
  REGISTERED: 'Registado',
  APPROVED: 'Aprovado',
  REJECTED: 'Rejeitado',
  VERIFIED: 'Verificado',
  COMPROMISED: 'Comprometido',
};

const ROLE_LABELS = {
  AUDITOR: 'Auditor',
  CONTRIBUTOR: 'Contribuidor',
};

function formatDateTime(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('pt-PT', {
    dateStyle: 'medium',
    timeStyle: 'medium',
  }).format(new Date(value));
}

function shortHash(value) {
  if (!value) return '—';
  if (value.length <= 20) return value;
  return `${value.slice(0, 12)}…${value.slice(-8)}`;
}

export function ChainView({ documentId, user }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [actionBusy, setActionBusy] = useState(false);
  const [actionMessage, setActionMessage] = useState(null);
  const [actionError, setActionError] = useState(null);

  const [rejectingVersion, setRejectingVersion] = useState(null);
  const [rejectNote, setRejectNote] = useState('');

  const loadChain = useCallback(async () => {
    if (!documentId) {
      setData(null);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetchDocumentChain(documentId);
      setData(response);
    } catch (err) {
      setData(null);
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [documentId]);

  useEffect(() => {
    setActionMessage(null);
    setActionError(null);
    setRejectingVersion(null);
    setRejectNote('');
    loadChain();
  }, [loadChain]);

  async function handleApprove(versionNumber) {
    setActionBusy(true);
    setActionError(null);
    setActionMessage(null);

    try {
      await submitVersionDecision(documentId, versionNumber, { decision: 'APPROVED' });
      setActionMessage(`Versão v${versionNumber} aprovada e registada na cadeia.`);
      await loadChain();
    } catch (err) {
      setActionError(err.detail || err.message);
    } finally {
      setActionBusy(false);
    }
  }

  async function handleRejectSubmit(event, versionNumber) {
    event.preventDefault();
    const trimmed = rejectNote.trim();
    if (!trimmed) {
      setActionError('A rejeição exige um motivo.');
      return;
    }

    setActionBusy(true);
    setActionError(null);
    setActionMessage(null);

    try {
      await submitVersionDecision(documentId, versionNumber, {
        decision: 'REJECTED',
        note: trimmed,
      });
      setRejectingVersion(null);
      setRejectNote('');
      setActionMessage(`Versão v${versionNumber} rejeitada e registada na cadeia.`);
      await loadChain();
    } catch (err) {
      setActionError(err.detail || err.message);
    } finally {
      setActionBusy(false);
    }
  }

  async function handleVerify(versionNumber) {
    setActionBusy(true);
    setActionError(null);
    setActionMessage(null);

    try {
      await requestVersionVerification(documentId, versionNumber);
      setActionMessage(
        `Pedido de verificação da versão v${versionNumber} enviado. O worker vai validar o ficheiro.`,
      );
      await loadChain();
    } catch (err) {
      setActionError(err.detail || err.message);
    } finally {
      setActionBusy(false);
    }
  }

  if (!documentId) {
    return (
      <section className="card empty-state">
        <h2>Cadeia de integridade</h2>
        <p className="muted">Indique o identificador de um documento para consultar a cadeia.</p>
      </section>
    );
  }

  if (loading && !data) {
    return (
      <section className="card" aria-busy="true">
        <p>A carregar a cadeia de acontecimentos...</p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="card">
        <div className="alert alert-error" role="alert">
          <strong>{error.title || 'Erro ao carregar cadeia'}:</strong>{' '}
          {error.detail || error.message}
        </div>
        <button type="button" className="btn btn-secondary" onClick={loadChain}>
          Tentar novamente
        </button>
      </section>
    );
  }

  if (!data) {
    return null;
  }

  const { document, integrity, events } = data;
  const isAuditor = user?.role === 'AUDITOR';
  const brokenAt = integrity?.valid === false ? integrity.brokenAt : null;

  return (
    <section className="stack-lg">
      <div className="card">
        <div className="section-header">
          <div>
            <h2>
              Documento #{document.id} — {document.name}
            </h2>
            <p className="muted">
              {events.length} {events.length === 1 ? 'acontecimento' : 'acontecimentos'} na cadeia
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={loadChain}
            disabled={loading}
          >
            {loading ? 'A atualizar...' : 'Atualizar'}
          </button>
        </div>

        <div
          className={`integrity-banner ${integrity.valid ? 'integrity-ok' : 'integrity-broken'}`}
          role="status"
        >
          {integrity.valid ? (
            <>
              <span className="badge badge-ok">Cadeia íntegra</span>
              <p>Todos os elos coincidem e mantêm a ligação criptográfica intacta.</p>
            </>
          ) : (
            <>
              <span className="badge badge-danger">Elo partido na posição #{brokenAt}</span>
              <p>
                <strong>Problema detetado:</strong> {integrity.reason}
              </p>
              <p className="muted">
                A partir do elo #{brokenAt}, o histórico deixou de corresponder aos hashes
                calculados.
              </p>
            </>
          )}
        </div>

        {actionMessage && (
          <div className="alert alert-ok" role="status">
            {actionMessage}
          </div>
        )}

        {actionError && (
          <div className="alert alert-error" role="alert">
            {actionError}
          </div>
        )}

        {Array.isArray(document.versions) && document.versions.length > 0 && (
          <div className="versions-panel">
            <h3>Versões e ações</h3>
            <ul className="version-list">
              {document.versions.map((version) => {
                const canDecide = isAuditor && version.status === 'REGISTERED';
                const canVerify =
                  version.status === 'REGISTERED' ||
                  version.status === 'APPROVED' ||
                  version.status === 'REJECTED';

                return (
                  <li key={version.id} className="version-row">
                    <div className="version-info">
                      <strong>
                        v{version.number} · {version.fileName}
                      </strong>
                      <span className={`badge badge-status-${version.status.toLowerCase()}`}>
                        {STATUS_LABELS[version.status] || version.status}
                      </span>
                    </div>

                    <div className="version-actions">
                      {canDecide && (
                        <>
                          <button
                            type="button"
                            className="btn btn-ok"
                            disabled={actionBusy}
                            onClick={() => handleApprove(version.number)}
                          >
                            Aprovar
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger"
                            disabled={actionBusy}
                            onClick={() => {
                              setRejectingVersion(
                                rejectingVersion === version.number ? null : version.number,
                              );
                              setRejectNote('');
                              setActionError(null);
                            }}
                          >
                            Rejeitar
                          </button>
                        </>
                      )}

                      {canVerify && (
                        <button
                          type="button"
                          className="btn btn-secondary"
                          disabled={actionBusy}
                          onClick={() => handleVerify(version.number)}
                        >
                          Pedir verificação
                        </button>
                      )}
                    </div>

                    {rejectingVersion === version.number && (
                      <form
                        className="reject-form"
                        onSubmit={(e) => handleRejectSubmit(e, version.number)}
                      >
                        <label className="field">
                          <span>Motivo da rejeição (obrigatório)</span>
                          <textarea
                            rows={2}
                            value={rejectNote}
                            onChange={(e) => setRejectNote(e.target.value)}
                            placeholder="Explique porque esta versão foi rejeitada..."
                            required
                          />
                        </label>
                        <div className="reject-form-actions">
                          <button type="submit" className="btn btn-danger" disabled={actionBusy}>
                            Confirmar rejeição
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() => setRejectingVersion(null)}
                          >
                            Cancelar
                          </button>
                        </div>
                      </form>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      <div className="card">
        <h3>Linha de acontecimentos</h3>

        {events.length === 0 ? (
          <p className="muted empty-state">
            Este documento ainda não tem acontecimentos registados na cadeia.
          </p>
        ) : (
          <ol className="chain-timeline">
            {events.map((event, index) => {
              const isBroken = brokenAt !== null && event.seq === brokenAt;
              const isAfterBreak = brokenAt !== null && event.seq > brokenAt;
              const isCompromisedEvent = event.type === 'COMPROMISED';

              return (
                <li key={event.id} className="chain-step">
                  {index > 0 && (
                    <div
                      className={`chain-connector ${isBroken || isAfterBreak ? 'chain-connector-broken' : ''}`}
                      aria-hidden="true"
                    >
                      {isBroken ? '✕ ligação quebrada' : '↓ encadeado'}
                    </div>
                  )}

                  <article
                    className={[
                      'event-card',
                      isBroken ? 'event-card-broken' : '',
                      isAfterBreak ? 'event-card-affected' : '',
                      isCompromisedEvent ? 'event-card-compromised' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <header className="event-header">
                      <div className="event-title-group">
                        <span className="seq-pill">Elo #{event.seq}</span>
                        <strong className="event-type">
                          {EVENT_LABELS[event.type] || event.type}
                        </strong>
                        <span className="version-pill">v{event.versionNumber}</span>
                        {isBroken && <span className="badge badge-danger">ELO PARTIDO</span>}
                        {isAfterBreak && <span className="badge badge-warn">Após elo partido</span>}
                      </div>
                      <time className="muted" dateTime={event.occurredAt}>
                        {formatDateTime(event.occurredAt)}
                      </time>
                    </header>

                    {isBroken && (
                      <div className="broken-callout" role="alert">
                        <strong>Falha de integridade neste elo:</strong> {integrity.reason}
                      </div>
                    )}

                    <dl className="event-meta">
                      <div>
                        <dt>Autor</dt>
                        <dd>
                          {event.actor?.name || `Utilizador #${event.actorId}`}{' '}
                          {event.actor?.role && (
                            <span className="muted">
                              ({ROLE_LABELS[event.actor.role] || event.actor.role})
                            </span>
                          )}
                        </dd>
                      </div>

                      {event.note && (
                        <div>
                          <dt>Nota</dt>
                          <dd>{event.note}</dd>
                        </div>
                      )}

                      {event.sha256 && (
                        <div>
                          <dt>SHA-256 do ficheiro</dt>
                          <dd>
                            <code title={event.sha256}>{shortHash(event.sha256)}</code>
                          </dd>
                        </div>
                      )}

                      <div>
                        <dt>Hash anterior</dt>
                        <dd>
                          <code title={event.prevHash}>{shortHash(event.prevHash)}</code>
                        </dd>
                      </div>

                      <div>
                        <dt>Hash deste elo</dt>
                        <dd>
                          <code title={event.hash}>{shortHash(event.hash)}</code>
                        </dd>
                      </div>
                    </dl>
                  </article>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}
