import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, before, beforeEach, describe, test } from 'node:test';
import { verifyChain } from '@proofchain/integrity';
import request from 'supertest';
import { signAccessToken } from '../src/modules/auth/auth.service.js';
import { storagePath } from '../src/modules/documents/documents.service.js';
import {
  registerPendingVersions,
  registerVersion,
} from '../src/modules/registration/registration.service.js';
import { createTestContext, createTestUser, resetDatabase } from './helpers/db.js';
import { startVerifier } from './helpers/verifier.js';

const SHA256_ABC = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';

describe('Worker: registar versões na cadeia', () => {
  const { prisma, app } = createTestContext();
  let verifier;
  let storageDir;
  let marta;

  // Envia um ficheiro pela API e devolve a versão gravada, ainda por registar.
  async function sendFile() {
    const res = await request(app)
      .post('/api/documents')
      .set('Authorization', `Bearer ${signAccessToken(marta)}`)
      .field('name', 'Relatório')
      .attach('file', Buffer.from('abc'), 'relatorio.txt')
      .expect(202);
    return prisma.version.findUnique({ where: { id: res.body.versions[0].id } });
  }

  before(async () => {
    verifier = await startVerifier();
    storageDir = await mkdtemp(path.join(os.tmpdir(), 'proofchain-'));
    process.env.STORAGE_DIR = storageDir;
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    marta = await createTestUser(prisma, { name: 'Marta', email: 'marta@proofchain.test' });
  });

  after(async () => {
    verifier.forceShutdown();
    await prisma.$disconnect();
    await rm(storageDir, { recursive: true, force: true });
  });

  test('calcula o hash do ficheiro e acrescenta REGISTERED à cadeia', async () => {
    const { id, documentId } = await sendFile();
    await registerPendingVersions(prisma);

    const events = await prisma.event.findMany({ where: { documentId } });
    assert.equal(events.length, 1);
    assert.equal(events[0].type, 'REGISTERED');
    assert.equal(events[0].sha256, SHA256_ABC);
    assert.equal(events[0].actorId, marta.id);
    assert.deepEqual(verifyChain(events), { valid: true });

    const version = await prisma.version.findUnique({ where: { id } });
    assert.equal(version.status, 'REGISTERED');
    assert.equal(version.checkRequestedById, null);
  });

  test('tratar a mesma versão duas vezes ao mesmo tempo só cria um elo', async () => {
    const version = await sendFile();
    await Promise.all([registerVersion(prisma, version), registerVersion(prisma, version)]);
    assert.equal(await prisma.event.count(), 1);
  });

  test('um ficheiro em falta fica na fila e não impede o seguinte', async () => {
    const missing = await sendFile();
    const next = await sendFile();
    await rm(storagePath(missing.storageKey));
    await registerPendingVersions(prisma);

    const versions = await prisma.version.findMany({ orderBy: { id: 'asc' } });
    assert.equal(versions[0].status, 'PENDING');
    assert.equal(versions[0].checkRequestedById, marta.id);
    assert.equal(versions[1].id, next.id);
    assert.equal(versions[1].status, 'REGISTERED');
  });
});
