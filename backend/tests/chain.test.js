import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import request from 'supertest';
import { signAccessToken } from '../src/modules/auth/auth.service.js';
import {
  createRegisteredDocument,
  createTestContext,
  createTestUser,
  resetDatabase,
} from './helpers/db.js';

describe('Rota da cadeia (GET /api/documents/:id/chain)', () => {
  let prisma;
  let app;
  let marta;
  let tiago;
  let auditor;
  let martaToken;
  let tiagoToken;
  let auditorToken;

  before(() => {
    const ctx = createTestContext();
    prisma = ctx.prisma;
    app = ctx.app;
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    marta = await createTestUser(prisma, {
      name: 'Marta Reis',
      email: 'marta@proofchain.test',
      role: 'CONTRIBUTOR',
    });
    tiago = await createTestUser(prisma, {
      name: 'Tiago Lopes',
      email: 'tiago@proofchain.test',
      role: 'CONTRIBUTOR',
    });
    auditor = await createTestUser(prisma, {
      name: 'Helena Duarte',
      email: 'auditoria@proofchain.test',
      role: 'AUDITOR',
    });
    martaToken = signAccessToken(marta);
    tiagoToken = signAccessToken(tiago);
    auditorToken = signAccessToken(auditor);
  });

  after(async () => {
    if (prisma) {
      await prisma.$disconnect();
    }
  });

  test('dono e auditor consultam uma cadeia intacta com valid=true', async () => {
    const { document } = await createRegisteredDocument(prisma, { ownerId: marta.id });

    await request(app)
      .post(`/api/documents/${document.id}/versions/1/decision`)
      .set('Authorization', `Bearer ${auditorToken}`)
      .send({ decision: 'APPROVED' })
      .expect(201);

    const ownerRes = await request(app)
      .get(`/api/documents/${document.id}/chain`)
      .set('Authorization', `Bearer ${martaToken}`)
      .expect(200);

    assert.equal(ownerRes.body.document.id, document.id);
    assert.deepEqual(ownerRes.body.integrity, { valid: true });
    assert.equal(ownerRes.body.events.length, 2);
    assert.equal(ownerRes.body.events[0].seq, 1);
    assert.equal(ownerRes.body.events[1].seq, 2);
    assert.equal('passwordHash' in ownerRes.body.events[0].actor, false);

    const auditorRes = await request(app)
      .get(`/api/documents/${document.id}/chain`)
      .set('Authorization', `Bearer ${auditorToken}`)
      .expect(200);

    assert.deepEqual(auditorRes.body.integrity, { valid: true });
  });

  test('um acontecimento falsificado na base de dados aparece com a sua posição brokenAt', async () => {
    const { document } = await createRegisteredDocument(prisma, { ownerId: marta.id });

    await request(app)
      .post(`/api/documents/${document.id}/versions/1/decision`)
      .set('Authorization', `Bearer ${auditorToken}`)
      .send({ decision: 'REJECTED', note: 'Motivo original' })
      .expect(201);

    // Simula adulteração direta do elo 2 na base de dados.
    await prisma.event.update({
      where: {
        documentId_seq: {
          documentId: document.id,
          seq: 2,
        },
      },
      data: {
        type: 'APPROVED',
        note: 'Falsificado',
      },
    });

    const res = await request(app)
      .get(`/api/documents/${document.id}/chain`)
      .set('Authorization', `Bearer ${auditorToken}`)
      .expect(200);

    assert.equal(res.body.integrity.valid, false);
    assert.equal(res.body.integrity.brokenAt, 2);
    assert.equal(typeof res.body.integrity.reason, 'string');
  });

  test('outro contribuidor recebe 404 e utilizador sem sessão recebe 401', async () => {
    const { document } = await createRegisteredDocument(prisma, { ownerId: marta.id });

    await request(app).get(`/api/documents/${document.id}/chain`).expect(401);

    await request(app)
      .get(`/api/documents/${document.id}/chain`)
      .set('Authorization', `Bearer ${tiagoToken}`)
      .expect(404);
  });

  test('identificador inválido devolve 400 e documento inexistente devolve 404', async () => {
    await request(app)
      .get('/api/documents/abc/chain')
      .set('Authorization', `Bearer ${martaToken}`)
      .expect(400);

    await request(app)
      .get('/api/documents/999999/chain')
      .set('Authorization', `Bearer ${martaToken}`)
      .expect(404);
  });
});
