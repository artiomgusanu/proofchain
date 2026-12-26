import { test } from 'node:test';
import request from 'supertest';
import { app } from '../src/app.js';

test('a API responde', async () => {
  await request(app).get('/health').expect(200, { status: 'ok' });
});
