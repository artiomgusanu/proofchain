import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { notFound } from '../../lib/errors.js';

const DEFAULT_STORAGE_DIR = path.join(import.meta.dirname, '..', '..', '..', 'storage');

function storageDir() {
  return process.env.STORAGE_DIR || DEFAULT_STORAGE_DIR;
}

export function storagePath(storageKey) {
  return path.join(storageDir(), storageKey);
}

// O storageKey fica de fora: é um pormenor interno do servidor.
const documentSelect = {
  id: true,
  name: true,
  ownerId: true,
  versions: { select: { id: true, number: true, fileName: true, status: true, createdAt: true } },
};

// O auditor vê tudo. Um contribuidor só vê o que é seu.
function visibleTo(user) {
  return user.role === 'AUDITOR' ? {} : { ownerId: user.id };
}

export async function createDocument(prisma, { ownerId, name, file }) {
  // O nome original nunca entra no caminho do disco.
  const storageKey = randomUUID();
  await mkdir(storageDir(), { recursive: true });
  await writeFile(storagePath(storageKey), file.buffer);

  // O Prisma cria o documento e a versão 1 na mesma transação.
  return prisma.document.create({
    data: {
      name,
      ownerId,
      versions: {
        create: {
          number: 1,
          fileName: file.originalname,
          storageKey,
          checkRequestedById: ownerId, // põe a versão na fila do worker
        },
      },
    },
    select: documentSelect,
  });
}

export function listDocuments(prisma, user) {
  return prisma.document.findMany({
    where: visibleTo(user),
    orderBy: { id: 'desc' },
    select: documentSelect,
  });
}

export async function getDocument(prisma, { documentId, user }) {
  const document = await prisma.document.findFirst({
    where: { id: documentId, ...visibleTo(user) },
    select: documentSelect,
  });
  // 404 também para documentos de outros, para não revelar que existem.
  if (!document) throw notFound('Documento não encontrado.');
  return document;
}
