import { GENESIS_HASH, hashEvent } from '@proofchain/integrity';
import { conflict, notFound, unprocessable } from '../../lib/errors.js';

export async function decideVersion(
  prisma,
  { documentId, versionNumber, actorId, decision, note },
) {
  const normalizedNote = note && note.length > 0 ? note : null;

  if (decision === 'REJECTED' && !normalizedNote) {
    throw unprocessable('A rejeição exige um motivo obrigatório no campo "note".', [
      { field: 'note', message: 'Indique o motivo da rejeição.' },
    ]);
  }

  return prisma.$transaction(async (tx) => {
    // Bloqueia o documento antes de ler o último elo para garantir uma cadeia sequencial sem corridas.
    const locked = await tx.$queryRaw`
      SELECT "id" FROM "Document" WHERE "id" = ${documentId} FOR UPDATE
    `;

    if (locked.length === 0) {
      throw notFound('Documento não encontrado.');
    }

    const version = await tx.version.findUnique({
      where: {
        documentId_number: {
          documentId,
          number: versionNumber,
        },
      },
    });

    if (!version) {
      throw notFound('Versão do documento não encontrada.');
    }

    if (version.status === 'APPROVED' || version.status === 'REJECTED') {
      throw conflict('Esta versão já tem uma decisão registada.');
    }

    if (version.status !== 'REGISTERED') {
      throw conflict(
        `A versão no estado ${version.status} não pode receber uma decisão. Só versões em REGISTERED podem ser decididas.`,
      );
    }

    const lastEvent = await tx.event.findFirst({
      where: { documentId },
      orderBy: { seq: 'desc' },
      select: { seq: true, hash: true },
    });

    const seq = lastEvent ? lastEvent.seq + 1 : 1;
    const prevHash = lastEvent ? lastEvent.hash : GENESIS_HASH;
    const occurredAt = new Date();

    const hash = hashEvent({
      documentId,
      seq,
      type: decision,
      actorId,
      versionNumber,
      sha256: null,
      note: normalizedNote,
      occurredAt,
      prevHash,
    });

    const event = await tx.event.create({
      data: {
        documentId,
        seq,
        type: decision,
        actorId,
        versionNumber,
        sha256: null,
        note: normalizedNote,
        occurredAt,
        prevHash,
        hash,
      },
      select: {
        id: true,
        documentId: true,
        seq: true,
        type: true,
        actorId: true,
        actor: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
        versionNumber: true,
        sha256: true,
        note: true,
        occurredAt: true,
        prevHash: true,
        hash: true,
      },
    });

    const updatedVersion = await tx.version.update({
      where: { id: version.id },
      data: { status: decision },
      select: {
        id: true,
        documentId: true,
        number: true,
        fileName: true,
        status: true,
        createdAt: true,
      },
    });

    return {
      version: updatedVersion,
      event,
    };
  });
}
