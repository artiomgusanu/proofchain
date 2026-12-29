import { useState } from 'react';
import { sendDocument } from '../../api/documents.js';

export function UploadForm({ onSent }) {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setSending(true);
    setError(null);

    try {
      // O FormData leva os campos "name" e "file", os nomes que a API espera.
      const document = await sendDocument(new FormData(form));
      form.reset();
      onSent(document);
    } catch (err) {
      setError(err);
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="card">
      <h2>Enviar documento</h2>
      {error && (
        <div className="alert alert-error" role="alert">
          <strong>{error.title}:</strong> {error.detail}
        </div>
      )}
      <form onSubmit={handleSubmit} className="lookup-form">
        <label className="field lookup-field">
          <span>Nome do documento</span>
          <input type="text" name="name" maxLength={200} required />
        </label>
        <label className="field lookup-field">
          <span>Ficheiro (até 10 MB)</span>
          <input type="file" name="file" required />
        </label>
        <button type="submit" className="btn btn-primary" disabled={sending}>
          {sending ? 'A enviar...' : 'Enviar'}
        </button>
      </form>
    </section>
  );
}
