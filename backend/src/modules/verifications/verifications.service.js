import { GENESIS_HASH, hashEvent } from '@proofchain/integrity';
import { conflict, notFound } from '../../lib/errors.js';
import { hashFile } from '../../lib/hashFile.js';
import { getDocument, storagePath } from '../documents/documents.service.js';

const CAN_VERIFY = ['REGISTERED', 'APPROVED', 'REJECTED'];

// Põe a versão na fila do worker.
export async function requestVerification(prisma, { documentId, number, user }) {
  // Devolve 404 se o documento não existir ou for de outra pessoa.
  const document = await getDocument(prisma, { documentId, user });
  if (!document.versions.some((version) => version.number === number)) {
    throw notFound('Versão do documento não encontrada.');
  }

  // As condições vão no próprio UPDATE, para dois pedidos ao mesmo tempo não passarem os dois.
  const { count } = await prisma.version.updateMany({
    where: { documentId, number, status: { in: CAN_VERIFY }, checkRequestedById: null },
    data: { checkRequestedById: user.id },
  });
  if (count === 0) {
    throw conflict(
      'Esta versão ainda não foi registada, já está comprometida ou já tem uma verificação em curso.',
    );
  }
}

// Trata, uma a uma, as versões com um pedido de verificação.
export async function verifyRequestedVersions(prisma) {
  const versions = await prisma.version.findMany({
    where: { status: { in: CAN_VERIFY }, checkRequestedById: { not: null } },
    orderBy: { id: 'asc' },
  });

  for (const version of versions) {
    try {
      await verifyVersion(prisma, version);
    } catch (err) {
      // A versão continua na fila, e o erro não impede as seguintes.
      console.error(`Não foi possível verificar a versão ${version.id}: ${err.message}`);
    }
  }
}

// Devolve null se o ficheiro já não existir. Os outros erros, como o gRPC desligado, seguem.
async function hashStoredFile(storageKey) {
  try {
    return await hashFile(storagePath(storageKey));
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

export async function verifyVersion(prisma, { id, documentId, storageKey }) {
  // Fora da transação, para não manter o documento bloqueado enquanto lê o ficheiro.
  const sha256 = await hashStoredFile(storageKey);

  await prisma.$transaction(async (tx) => {
    // Só um processo de cada vez acrescenta elos a este documento.
    await tx.$queryRaw`SELECT "id" FROM "Document" WHERE "id" = ${documentId} FOR UPDATE`;

    // Lê outra vez, porque outro worker pode ter tratado o pedido entretanto.
    const version = await tx.version.findUnique({ where: { id } });
    if (!version.checkRequestedById) return;

    const registered = await tx.event.findFirst({
      where: { documentId, versionNumber: version.number, type: 'REGISTERED' },
    });
    const lastEvent = await tx.event.findFirst({
      where: { documentId },
      orderBy: { seq: 'desc' },
    });

    const isIntact = sha256 !== null && sha256 === registered?.sha256;
    const event = {
      documentId,
      seq: lastEvent ? lastEvent.seq + 1 : 1,
      type: isIntact ? 'VERIFIED' : 'COMPROMISED',
      actorId: version.checkRequestedById,
      versionNumber: version.number,
      sha256,
      note: sha256 === null ? 'O ficheiro já não existe no servidor.' : null,
      occurredAt: new Date(),
      prevHash: lastEvent ? lastEvent.hash : GENESIS_HASH,
    };

    await tx.event.create({ data: { ...event, hash: hashEvent(event) } });
    await tx.version.update({
      where: { id },
      // Se estiver intacto, o estado mantém-se: uma versão aprovada continua aprovada.
      data: { status: isIntact ? version.status : 'COMPROMISED', checkRequestedById: null },
    });
  });
}
