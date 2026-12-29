import { GENESIS_HASH, hashEvent } from '@proofchain/integrity';
import { hashFile } from '../../lib/hashFile.js';
import { storagePath } from '../documents/documents.service.js';

// Trata, uma a uma, as versões enviadas que ainda não estão na cadeia.
export async function registerPendingVersions(prisma) {
  const versions = await prisma.version.findMany({
    where: { status: 'PENDING', checkRequestedById: { not: null } },
    orderBy: { id: 'asc' },
  });

  for (const version of versions) {
    try {
      await registerVersion(prisma, version);
    } catch (err) {
      // A versão continua na fila, e o erro não impede as seguintes.
      console.error(`Não foi possível registar a versão ${version.id}: ${err.message}`);
    }
  }
}

export async function registerVersion(prisma, { id, documentId, storageKey }) {
  // Fora da transação, para não manter o documento bloqueado enquanto lê o ficheiro.
  const sha256 = await hashFile(storagePath(storageKey));

  await prisma.$transaction(async (tx) => {
    // Só um processo de cada vez acrescenta elos a este documento.
    await tx.$queryRaw`SELECT "id" FROM "Document" WHERE "id" = ${documentId} FOR UPDATE`;

    // Lê outra vez, porque outro worker pode ter registado a versão entretanto.
    const version = await tx.version.findUnique({ where: { id } });
    if (version.status !== 'PENDING' || !version.checkRequestedById) return;

    const lastEvent = await tx.event.findFirst({
      where: { documentId },
      orderBy: { seq: 'desc' },
    });

    const event = {
      documentId,
      seq: lastEvent ? lastEvent.seq + 1 : 1,
      type: 'REGISTERED',
      actorId: version.checkRequestedById,
      versionNumber: version.number,
      sha256,
      occurredAt: new Date(),
      prevHash: lastEvent ? lastEvent.hash : GENESIS_HASH,
    };

    await tx.event.create({ data: { ...event, hash: hashEvent(event) } });
    await tx.version.update({
      where: { id },
      data: { status: 'REGISTERED', checkRequestedById: null },
    });
  });
}
