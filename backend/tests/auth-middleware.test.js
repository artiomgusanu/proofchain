import assert from 'node:assert/strict';
import { test } from 'node:test';
import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { requireAuth, requireRole } from '../src/middleware/auth.js';
import { errorHandler } from '../src/middleware/errorHandler.js';

const SECRET = 'segredo-testes-middleware-proofchain';
process.env.JWT_SECRET = process.env.JWT_SECRET || SECRET;

function makeProtectedApp() {
  const app = express();
  app.get('/privado', requireAuth, (req, res) => res.json({ user: req.user }));
  app.get('/auditoria', requireAuth, requireRole('AUDITOR'), (req, res) =>
    res.json({ ok: true, user: req.user }),
  );
  app.use(errorHandler);
  return app;
}

test('requireAuth preenche req.user com id e role num token válido', async () => {
  const token = jwt.sign({ role: 'CONTRIBUTOR' }, process.env.JWT_SECRET, {
    subject: '7',
    expiresIn: '1h',
  });

  const res = await request(makeProtectedApp())
    .get('/privado')
    .set('Authorization', `Bearer ${token}`)
    .expect(200);

  assert.deepEqual(res.body, { user: { id: 7, role: 'CONTRIBUTOR' } });
});

test('requireAuth devolve 401 quando falta o token', async () => {
  const res = await request(makeProtectedApp()).get('/privado').expect(401);

  assert.equal(res.body.status, 401);
  assert.equal(typeof res.body.title, 'string');
  assert.equal(typeof res.body.detail, 'string');
});

test('requireAuth devolve 401 para token expirado', async () => {
  const expiredToken = jwt.sign({ role: 'CONTRIBUTOR' }, process.env.JWT_SECRET, {
    subject: '7',
    expiresIn: -10,
  });

  const res = await request(makeProtectedApp())
    .get('/privado')
    .set('Authorization', `Bearer ${expiredToken}`)
    .expect(401);

  assert.equal(res.body.status, 401);
  assert.match(res.body.detail, /expirou/i);
});

test('requireAuth devolve 401 para token assinado com outro segredo', async () => {
  const badToken = jwt.sign({ role: 'AUDITOR' }, 'outro-segredo', {
    subject: '1',
    expiresIn: '1h',
  });

  const res = await request(makeProtectedApp())
    .get('/privado')
    .set('Authorization', `Bearer ${badToken}`)
    .expect(401);

  assert.equal(res.body.status, 401);
});

test('requireRole devolve 403 para papel sem permissão e 200 para AUDITOR', async () => {
  const contributorToken = jwt.sign({ role: 'CONTRIBUTOR' }, process.env.JWT_SECRET, {
    subject: '2',
    expiresIn: '1h',
  });
  const auditorToken = jwt.sign({ role: 'AUDITOR' }, process.env.JWT_SECRET, {
    subject: '3',
    expiresIn: '1h',
  });

  const app = makeProtectedApp();

  const forbiddenRes = await request(app)
    .get('/auditoria')
    .set('Authorization', `Bearer ${contributorToken}`)
    .expect(403);
  assert.equal(forbiddenRes.body.status, 403);

  const okRes = await request(app)
    .get('/auditoria')
    .set('Authorization', `Bearer ${auditorToken}`)
    .expect(200);
  assert.deepEqual(okRes.body, { ok: true, user: { id: 3, role: 'AUDITOR' } });
});

test('validação devolve 400 com lista de erros em formato uniforme', async () => {
  const app = createApp({ prisma: {} });

  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'A', email: 'invalido', password: '123' })
    .expect(400);

  assert.equal(res.body.status, 400);
  assert.equal(typeof res.body.title, 'string');
  assert.equal(typeof res.body.detail, 'string');
  assert.ok(Array.isArray(res.body.errors));
  assert.ok(res.body.errors.length >= 3);
});

test('rejeição sem motivo devolve 422 antes de tocar na base de dados', async () => {
  const auditorToken = jwt.sign({ role: 'AUDITOR' }, process.env.JWT_SECRET, {
    subject: '3',
    expiresIn: '1h',
  });
  const app = createApp({ prisma: {} });

  const res = await request(app)
    .post('/api/documents/1/versions/1/decision')
    .set('Authorization', `Bearer ${auditorToken}`)
    .send({ decision: 'REJECTED', note: '   ' })
    .expect(422);

  assert.equal(res.body.status, 422);
  assert.equal(res.body.title, 'Regra de negócio violada');
});
