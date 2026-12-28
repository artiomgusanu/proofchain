import { verifyChain } from '@proofchain/integrity';
import { notFound } from '../../lib/errors.js';

export async function getDocumentChain(prisma, { documentId, user }) {
  // A propriedade entra no filtro da consulta: um documento de outro contribuidor devolve 404.
  const where = user.role === 'AUDITOR' ? { id: documentId } : { id: documentId, ownerId: user.id };

  const document = await prisma.document.findFirst({
    where,
    select: {
      id: true,
      name: true,
      ownerId: true,
      versions: {
        orderBy: { number: 'asc' },
        select: {
          id: true,
          number: true,
          fileName: true,
          status: true,
          createdAt: true,
        },
      },
    },
  });

  if (!document) {
    throw notFound('Documento não encontrado.');
  }

  const events = await prisma.event.findMany({
    where: { documentId: document.id },
    orderBy: { seq: 'asc' },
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

  const integrity = verifyChain(events);

  return {
    document,
    integrity,
    events,
  };
}
