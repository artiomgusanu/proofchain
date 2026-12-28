import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createTestContext, resetDatabase } from './helpers/db.js';

describe('Contas e papéis (/api/auth)', () => {
  let prisma;
  let app;

  before(() => {
    const ctx = createTestContext();
    prisma = ctx.prisma;
    app = ctx.app;
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
  });

  after(async () => {
    if (prisma) {
      await prisma.$disconnect();
    }
  });

  test('regista contribuidor, faz login e devolve perfil sem passwordHash', async () => {
    const registerRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Marta Reis',
        email: 'Marta@ProofChain.test',
        password: 'password-segura-123',
      })
      .expect(201);

    assert.equal(typeof registerRes.body.token, 'string');
    assert.equal(registerRes.body.user.email, 'marta@proofchain.test');
    assert.equal(registerRes.body.user.role, 'CONTRIBUTOR');
    assert.equal('passwordHash' in registerRes.body.user, false);

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'marta@proofchain.test',
        password: 'password-segura-123',
      })
      .expect(200);

    assert.equal(typeof loginRes.body.token, 'string');
    assert.equal(loginRes.body.user.id, registerRes.body.user.id);
    assert.equal('passwordHash' in loginRes.body.user, false);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.token}`)
      .expect(200);

    assert.deepEqual(meRes.body.user, {
      id: registerRes.body.user.id,
      name: 'Marta Reis',
      email: 'marta@proofchain.test',
      role: 'CONTRIBUTOR',
    });
  });

  test('ninguém se consegue registar como auditor mesmo enviando role AUDITOR', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Tentativa Auditor',
        email: 'falso-auditor@proofchain.test',
        password: 'password-segura-123',
        role: 'AUDITOR',
      })
      .expect(201);

    assert.equal(res.body.user.role, 'CONTRIBUTOR');

    const stored = await prisma.user.findUnique({
      where: { email: 'falso-auditor@proofchain.test' },
    });
    assert.equal(stored.role, 'CONTRIBUTOR');
  });

  test('devolve 409 ao registar email já existente', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Marta Reis',
        email: 'marta@proofchain.test',
        password: 'password-segura-123',
      })
      .expect(201);

    const dupRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Outra Marta',
        email: 'marta@proofchain.test',
        password: 'outra-password-123',
      })
      .expect(409);

    assert.equal(dupRes.body.status, 409);
  });

  test('devolve 401 com credenciais erradas e com token expirado', async () => {
    const reg = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Tiago Lopes',
        email: 'tiago@proofchain.test',
        password: 'password-segura-123',
      })
      .expect(201);

    await request(app)
      .post('/api/auth/login')
      .send({
        email: 'tiago@proofchain.test',
        password: 'password-errada',
      })
      .expect(401);

    await request(app).get('/api/auth/me').expect(401);

    const expiredToken = jwt.sign({ role: 'CONTRIBUTOR' }, process.env.JWT_SECRET, {
      subject: String(reg.body.user.id),
      expiresIn: -5,
    });

    const expiredRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`)
      .expect(401);

    assert.equal(expiredRes.body.status, 401);
  });
});
