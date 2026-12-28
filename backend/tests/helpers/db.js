import { PrismaClient } from '@prisma/client';
import { GENESIS_HASH, hashEvent } from '@proofchain/integrity';
import argon2 from 'argon2';
import '../../src/lib/env.js';
import { createApp } from '../../src/app.js';

export const DEFAULT_TEST_JWT_SECRET = 'segredo-testes-proofchain-nao-usar-em-producao';

export function ensureTestEnv() {
  if (!process.env.JWT_SECRET) {
    process.env.JWT_SECRET = DEFAULT_TEST_JWT_SECRET;
  }

  const testUrl = process.env.TEST_DATABASE_URL?.trim();
  if (!testUrl) {
    throw new Error(
      'TEST_DATABASE_URL não está definida. Copie .env.example para .env e arranque a base de dados (docker compose up -d db).',
    );
  }

  const dbName = new URL(testUrl).pathname.replace(/^\//, '');
  if (!dbName.toLowerCase().includes('test')) {
    throw new Error(
      `Recusado correr testes numa base de dados sem "test" no nome (${dbName}) para proteger dados locais.`,
    );
  }

  return testUrl;
}

export function createTestContext() {
  const testUrl = ensureTestEnv();
  const prisma = new PrismaClient({
    datasources: { db: { url: testUrl } },
  });
  const app = createApp({ prisma });
  return { prisma, app };
}

export async function resetDatabase(prisma) {
  await prisma.event.deleteMany();
  await prisma.version.deleteMany();
  await prisma.document.deleteMany();
  await prisma.user.deleteMany();
}

export async function createTestUser(
  prisma,
  { name, email, password = 'password-segura-123', role = 'CONTRIBUTOR' },
) {
  const passwordHash = await argon2.hash(password, {
    type: argon2.argon2id,
  });

  return prisma.user.create({
    data: { name, email, passwordHash, role },
    select: { id: true, name: true, email: true, role: true },
  });
}

export async function createRegisteredDocument(
  prisma,
  {
    ownerId,
    name = 'Relatório Mensal',
    fileName = 'relatorio.csv',
    storageKey = `test-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    sha256 = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    status = 'REGISTERED',
    withRegisteredEvent = true,
  },
) {
  const document = await prisma.document.create({
    data: { name, ownerId },
  });

  const version = await prisma.version.create({
    data: {
      documentId: document.id,
      number: 1,
      fileName,
      storageKey,
      status,
    },
  });

  let event = null;
  if (withRegisteredEvent) {
    const occurredAt = new Date('2026-12-28T10:00:00.000Z');
    const hash = hashEvent({
      documentId: document.id,
      seq: 1,
      type: 'REGISTERED',
      actorId: ownerId,
      versionNumber: 1,
      sha256,
      note: null,
      occurredAt,
      prevHash: GENESIS_HASH,
    });

    event = await prisma.event.create({
      data: {
        documentId: document.id,
        seq: 1,
        type: 'REGISTERED',
        actorId: ownerId,
        versionNumber: 1,
        sha256,
        note: null,
        occurredAt,
        prevHash: GENESIS_HASH,
        hash,
      },
    });
  }

  return { document, version, event };
}
