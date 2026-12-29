import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, before, beforeEach, describe, test } from 'node:test';
import request from 'supertest';
import { signAccessToken } from '../src/modules/auth/auth.service.js';
import { createTestContext, createTestUser, resetDatabase } from './helpers/db.js';

describe('Documentos (/api/documents)', () => {
  const { prisma, app } = createTestContext();
  let storageDir;
  let marta;
  let tiago;
  let auditor;

  function get(user, url) {
    return request(app)
      .get(url)
      .set('Authorization', `Bearer ${signAccessToken(user)}`);
  }

  function send(user, content = 'abc') {
    return request(app)
      .post('/api/documents')
      .set('Authorization', `Bearer ${signAccessToken(user)}`)
      .field('name', 'Relatório')
      .attach('file', Buffer.from(content), 'medições.txt');
  }

  before(async () => {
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
  });

  after(async () => {
    await prisma.$disconnect();
    await rm(storageDir, { recursive: true, force: true });
  });

  test('guarda o ficheiro e deixa a versão 1 na fila do worker', async () => {
    const res = await send(marta).expect(202);
    const [version] = res.body.versions;
    assert.equal(res.body.ownerId, marta.id);
    assert.equal(version.number, 1);
    assert.equal(version.status, 'PENDING');
    assert.equal(version.fileName, 'medições.txt');
    assert.equal(version.storageKey, undefined);

    const saved = await prisma.version.findUnique({ where: { id: version.id } });
    assert.equal(saved.checkRequestedById, marta.id);
    assert.equal(await readFile(path.join(storageDir, saved.storageKey), 'utf8'), 'abc');
  });

  test('cada contribuidor vê só os seus documentos e o auditor vê todos', async () => {
    const { body } = await send(marta).expect(202);
    const url = `/api/documents/${body.id}`;

    await get(marta, url).expect(200);
    await get(tiago, url).expect(404);
    await get(auditor, url).expect(200);

    const tiagoList = await get(tiago, '/api/documents').expect(200);
    assert.equal(tiagoList.body.documents.length, 0);
    const auditorList = await get(auditor, '/api/documents').expect(200);
    assert.equal(auditorList.body.documents.length, 1);
  });

  test('recusa quem não tem sessão e quem é auditor', async () => {
    await request(app).get('/api/documents').expect(401);
    await send(auditor).expect(403);
    assert.equal(await prisma.document.count(), 0);
  });

  test('recusa um envio sem ficheiro, sem nome ou acima de 10 MB', async () => {
    const post = () =>
      request(app)
        .post('/api/documents')
        .set('Authorization', `Bearer ${signAccessToken(marta)}`);

    await post().field('name', 'Sem ficheiro').expect(400);
    await post().attach('file', Buffer.from('abc'), 'sem-nome.txt').expect(400);
    await send(marta, Buffer.alloc(10 * 1024 * 1024 + 1)).expect(413);
    assert.equal(await prisma.document.count(), 0);
  });
});
