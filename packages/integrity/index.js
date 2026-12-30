import { createHash } from 'node:crypto';
import path from 'node:path';

export const GENESIS_HASH = '0'.repeat(64);

// Contrato gRPC, lido pelo verifier e pelo worker.
export const HASH_PROTO_PATH = path.join(import.meta.dirname, 'hash.proto');

/**
 * Calcula o SHA-256 de um acontecimento.
 * A ordem dos campos é definida pelo modelo-dados.md.
 */
export function hashEvent(event) {
  const payload = [
    event.documentId,
    event.seq,
    event.type,
    event.actorId,
    event.versionNumber,
    event.sha256 ?? '',
    event.note ?? '',
    new Date(event.occurredAt).toISOString(),
    event.prevHash,
  ];

  return createHash('sha256').update(JSON.stringify(payload), 'utf8').digest('hex');
}

/**
 * Verifica a integridade de uma cadeia de acontecimentos.
 * Devolve o primeiro erro encontrado.
 */
export function verifyChain(events) {
  const sortedEvents = [...events].sort((a, b) => a.seq - b.seq);

  let previousHash = GENESIS_HASH;
  let expectedSeq = 1;

  for (const event of sortedEvents) {
    if (event.seq !== expectedSeq) {
      return {
        valid: false,
        brokenAt: expectedSeq,
        reason: `Sequência inválida: esperado ${expectedSeq}, recebido ${event.seq}`,
      };
    }

    if (event.prevHash !== previousHash) {
      return {
        valid: false,
        brokenAt: event.seq,
        reason: 'O prevHash não corresponde ao hash do acontecimento anterior',
      };
    }

    if (event.hash !== hashEvent(event)) {
      return {
        valid: false,
        brokenAt: event.seq,
        reason: 'O hash do acontecimento não corresponde ao hash recalculado',
      };
    }

    previousHash = event.hash;
    expectedSeq++;
  }

  return { valid: true };
}
