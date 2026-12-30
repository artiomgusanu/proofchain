import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, before, beforeEach, describe, test } from 'node:test';
import { verifyChain } from '@proofchain/integrity';
import request from 'supertest';
import { signAccessToken } from '../src/modules/auth/auth.service.js';
import { storagePath } from '../src/modules/documents/documents.service.js';
import {
  verifyRequestedVersions,
  verifyVersion,
} from '../src/modules/verifications/verifications.service.js';
import {
  createRegisteredDocument,
  createTestContext,
  createTestUser,
  resetDatabase,
} from './helpers/db.js';
import { startVerifier } from './helpers/verifier.js';

describe('Verificar uma versão', () => {
  const { prisma, app } = createTestContext();
  let verifier;
  let storageDir;
  let marta;
  let tiago;
  let auditor;
  let document;
  let version;

  function requestCheck(user, number = 1) {
    return request(app)
      .post(`/api/documents/${document.id}/versions/${number}/verifications`)
      .set('Authorization', `Bearer ${signAccessToken(user)}`);
  }

  function readVersion() {
    return prisma.version.findUnique({ where: { id: version.id } });
  }

  function readEvents() {
    return prisma.event.findMany({ where: { documentId: document.id }, orderBy: { seq: 'asc' } });
  }

  before(async () => {
    verifier = await startVerifier();
    storageDir = await mkdtemp(path.join(os.tmpdir(), 'proofchain-'));
    process.env.STORAGE_DIR = storageDir;
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    marta = await createTestUser(prisma, { name: 'Marta', email: 'marta@proofchain.test' });
    tiago = await createTestUser(prisma, { name: 'Tiago', email: 'tiago@proofchain.test' });
    auditor = await createTestUser(prisma, {
      name: 'Helena',
      email: 'auditoria@proofchain.test',
      role: 'AUDITOR',
    });
    // Documento já registado, com o hash de "abc".
    ({ document, version } = await createRegisteredDocument(prisma, { ownerId: marta.id }));
    await writeFile(storagePath(version.storageKey), 'abc');
  });

  after(async () => {
    verifier.forceShutdown();
    await prisma.$disconnect();
    await rm(storageDir, { recursive: true, force: true });
  });

  test('o dono e o auditor podem pedir, e a versão fica na fila', async () => {
    const res = await requestCheck(marta).expect(202);
    assert.deepEqual(res.body, { status: 'queued' });
    assert.equal((await readVersion()).checkRequestedById, marta.id);

    await verifyRequestedVersions(prisma);
    await requestCheck(auditor).expect(202);
    assert.equal((await readVersion()).checkRequestedById, auditor.id);
  });

  test('recusa quem não tem sessão, quem não é dono e uma versão que não existe', async () => {
    await request(app).post(`/api/documents/${document.id}/versions/1/verifications`).expect(401);
    await requestCheck(tiago).expect(404);
    await requestCheck(marta, 2).expect(404);
    await requestCheck(marta, 'x').expect(400);
    assert.equal((await readVersion()).checkRequestedById, null);
  });

  test('recusa um segundo pedido enquanto o primeiro está na fila', async () => {
    await requestCheck(marta).expect(202);
    await requestCheck(auditor).expect(409);
    assert.equal((await readVersion()).checkRequestedById, marta.id);
  });

  test('recusa uma versão ainda por registar ou já comprometida', async () => {
    for (const status of ['PENDING', 'COMPROMISED']) {
      await prisma.version.update({ where: { id: version.id }, data: { status } });
      await requestCheck(marta).expect(409);
    }
  });

  test('ficheiro igual: acrescenta VERIFIED e mantém o estado', async () => {
    await prisma.version.update({ where: { id: version.id }, data: { status: 'APPROVED' } });
    await requestCheck(auditor).expect(202);
    await verifyRequestedVersions(prisma);

    const events = await readEvents();
    assert.equal(events.length, 2);
    assert.equal(events[1].type, 'VERIFIED');
    assert.equal(events[1].actorId, auditor.id);
    assert.equal(events[1].sha256, events[0].sha256);
    assert.deepEqual(verifyChain(events), { valid: true });

    const saved = await readVersion();
    assert.equal(saved.status, 'APPROVED');
    assert.equal(saved.checkRequestedById, null);
  });

  test('ficheiro alterado: acrescenta COMPROMISED', async () => {
    await writeFile(storagePath(version.storageKey), 'abd');
    await requestCheck(marta).expect(202);
    await verifyRequestedVersions(prisma);

    const events = await readEvents();
    assert.equal(events[1].type, 'COMPROMISED');
    assert.notEqual(events[1].sha256, events[0].sha256);
    assert.deepEqual(verifyChain(events), { valid: true });
    assert.equal((await readVersion()).status, 'COMPROMISED');
  });

  test('ficheiro apagado: acrescenta COMPROMISED com a explicação', async () => {
    await rm(storagePath(version.storageKey));
    await requestCheck(marta).expect(202);
    await verifyRequestedVersions(prisma);

    const events = await readEvents();
    assert.equal(events[1].type, 'COMPROMISED');
    assert.equal(events[1].sha256, null);
    assert.match(events[1].note, /já não existe/);
    assert.deepEqual(verifyChain(events), { valid: true });
  });

  test('tratar o mesmo pedido duas vezes ao mesmo tempo só cria um elo', async () => {
    await requestCheck(marta).expect(202);
    await Promise.all([verifyVersion(prisma, version), verifyVersion(prisma, version)]);
    assert.equal((await readEvents()).length, 2);
  });

  test('com o gRPC desligado, a versão fica na fila e não é dada como comprometida', async () => {
    const url = process.env.VERIFIER_URL;
    process.env.VERIFIER_URL = '127.0.0.1:1';
    try {
      await requestCheck(marta).expect(202);
      await verifyRequestedVersions(prisma);
    } finally {
      process.env.VERIFIER_URL = url;
    }

    assert.equal((await readEvents()).length, 1);
    const saved = await readVersion();
    assert.equal(saved.status, 'REGISTERED');
    assert.equal(saved.checkRequestedById, marta.id);
  });
});
