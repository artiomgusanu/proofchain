import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { PrismaClient } from '@prisma/client';
import '../src/lib/env.js';

describe('Base de dados de testes', () => {
  let prisma;

  before(() => {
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

    prisma = new PrismaClient({
      datasources: { db: { url: testUrl } },
    });
  });

  after(async () => {
    if (prisma) {
      await prisma.$disconnect();
    }
  });

  test('liga-se à base de dados PostgreSQL de testes e executa uma consulta', async () => {
    const count = await prisma.user.count();
    assert.equal(typeof count, 'number');
  });
});
