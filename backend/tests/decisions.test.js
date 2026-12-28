import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import { verifyChain } from '@proofchain/integrity';
import request from 'supertest';
import { signAccessToken } from '../src/modules/auth/auth.service.js';
import {
  createRegisteredDocument,
  createTestContext,
  createTestUser,
  resetDatabase,
} from './helpers/db.js';

describe('Decisões de auditoria (POST /api/documents/:id/versions/:number/decision)', () => {
  let prisma;
  let app;
  let contributor;
  let auditor;
  let contributorToken;
  let auditorToken;

  before(() => {
    const ctx = createTestContext();
    prisma = ctx.prisma;
    app = ctx.app;
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    contributor = await createTestUser(prisma, {
      name: 'Marta Reis',
      email: 'marta@proofchain.test',
      role: 'CONTRIBUTOR',
    });
    auditor = await createTestUser(prisma, {
      name: 'Helena Duarte',
      email: 'auditoria@proofchain.test',
      role: 'AUDITOR',
    });
    contributorToken = signAccessToken(contributor);
    auditorToken = signAccessToken(auditor);
  });

  after(async () => {
    if (prisma) {
      await prisma.$disconnect();
    }
  });

  test('auditor aprova versão REGISTERED e acrescenta elo válido à cadeia', async () => {
    const { document } = await createRegisteredDocument(prisma, { ownerId: contributor.id });

    const res = await request(app)
      .post(`/api/documents/${document.id}/versions/1/decision`)
      .set('Authorization', `Bearer ${auditorToken}`)
      .send({ decision: 'APPROVED', note: 'Dados conferidos.' })
      .expect(201);

    assert.equal(res.body.version.status, 'APPROVED');
    assert.equal(res.body.event.type, 'APPROVED');
    assert.equal(res.body.event.seq, 2);
    assert.equal(res.body.event.actorId, auditor.id);
    assert.equal(res.body.event.note, 'Dados conferidos.');

    const events = await prisma.event.findMany({
      where: { documentId: document.id },
      orderBy: { seq: 'asc' },
    });
    assert.equal(events.length, 2);
    assert.deepEqual(verifyChain(events), { valid: true });
  });

  test('auditor rejeita versão com motivo obrigatório e rejeição sem motivo dá 422', async () => {
    const { document } = await createRegisteredDocument(prisma, { ownerId: contributor.id });

    await request(app)
      .post(`/api/documents/${document.id}/versions/1/decision`)
      .set('Authorization', `Bearer ${auditorToken}`)
      .send({ decision: 'REJECTED' })
      .expect(422);

    const res = await request(app)
      .post(`/api/documents/${document.id}/versions/1/decision`)
      .set('Authorization', `Bearer ${auditorToken}`)
      .send({ decision: 'REJECTED', note: 'Faltam assinaturas no anexo.' })
      .expect(201);

    assert.equal(res.body.version.status, 'REJECTED');
    assert.equal(res.body.event.type, 'REJECTED');
    assert.equal(res.body.event.note, 'Faltam assinaturas no anexo.');
  });

  test('decidir duas vezes a mesma versão devolve 409', async () => {
    const { document } = await createRegisteredDocument(prisma, { ownerId: contributor.id });

    await request(app)
      .post(`/api/documents/${document.id}/versions/1/decision`)
      .set('Authorization', `Bearer ${auditorToken}`)
      .send({ decision: 'APPROVED' })
      .expect(201);

    const secondRes = await request(app)
      .post(`/api/documents/${document.id}/versions/1/decision`)
      .set('Authorization', `Bearer ${auditorToken}`)
      .send({ decision: 'REJECTED', note: 'Segunda tentativa' })
      .expect(409);

    assert.equal(secondRes.body.status, 409);
  });

  test('decidir versão ainda PENDING devolve 409', async () => {
    const { document } = await createRegisteredDocument(prisma, {
      ownerId: contributor.id,
      status: 'PENDING',
      withRegisteredEvent: false,
    });

    await request(app)
      .post(`/api/documents/${document.id}/versions/1/decision`)
      .set('Authorization', `Bearer ${auditorToken}`)
      .send({ decision: 'APPROVED' })
      .expect(409);
  });

  test('contribuidor recebe 403 e pedido sem sessão recebe 401', async () => {
    const { document } = await createRegisteredDocument(prisma, { ownerId: contributor.id });

    await request(app)
      .post(`/api/documents/${document.id}/versions/1/decision`)
      .send({ decision: 'APPROVED' })
      .expect(401);

    await request(app)
      .post(`/api/documents/${document.id}/versions/1/decision`)
      .set('Authorization', `Bearer ${contributorToken}`)
      .send({ decision: 'APPROVED' })
      .expect(403);
  });

  test('documento ou versão inexistente devolve 404', async () => {
    await request(app)
      .post('/api/documents/999999/versions/1/decision')
      .set('Authorization', `Bearer ${auditorToken}`)
      .send({ decision: 'APPROVED' })
      .expect(404);
  });
});
