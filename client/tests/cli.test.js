import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { registerPendingVersions } from '../../backend/src/modules/registration/registration.service.js';
import { verifyRequestedVersions } from '../../backend/src/modules/verifications/verifications.service.js';
import { storagePath } from '../../backend/src/modules/documents/documents.service.js';
import {
  createTestContext,
  createTestUser,
  resetDatabase,
} from '../../backend/tests/helpers/db.js';
import { startVerifier } from '../../backend/tests/helpers/verifier.js';

const CLI = path.join(import.meta.dirname, '..', 'src', 'cli.js');
const PASSWORD = 'password-segura-123';

// Corre o programa como no terminal, contra a API verdadeira e a base de dados de testes.
describe('Programa de terminal', () => {
  const { prisma, app } = createTestContext();
  let verifier;
  let server;
  let dir;
  let filePath;
  let workerTimer;

  function run(...args) {
    const env = {
      ...process.env,
      HOME: dir, // o token fica na pasta temporária
      USERPROFILE: dir, // o mesmo, em Windows
      PROOFCHAIN_URL: `http://127.0.0.1:${server.address().port}`,
      PROOFCHAIN_PASSWORD: PASSWORD,
    };
    return new Promise((resolve) => {
      execFile(process.execPath, [CLI, ...args], { env }, (err, stdout, stderr) => {
        resolve({ code: err?.code ?? 0, output: stdout + stderr });
      });
    });
  }

  before(async () => {
    dir = await mkdtemp(path.join(os.tmpdir(), 'proofchain-'));
    process.env.STORAGE_DIR = path.join(dir, 'storage');
    filePath = path.join(dir, 'medições.txt');
    await writeFile(filePath, 'abc');

    await resetDatabase(prisma);
    await createTestUser(prisma, { name: 'Marta', email: 'marta@proofchain.test' });
    await createTestUser(prisma, { name: 'Tiago', email: 'tiago@proofchain.test' });
    verifier = await startVerifier();
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', resolve);
    });
    // Faz de worker durante os testes.
    workerTimer = setInterval(() => verifyRequestedVersions(prisma), 200);
  });

  after(async () => {
    clearInterval(workerTimer);
    server.close();
    verifier.forceShutdown();
    await prisma.$disconnect();
    await rm(dir, { recursive: true, force: true });
  });

  test('sem sessão, explica que é preciso entrar', async () => {
    const { code, output } = await run('listar');
    assert.equal(code, 1);
    assert.match(output, /Sem sessão/);
  });

  test('entra, envia, lista e verifica um ficheiro intacto', async () => {
    assert.match((await run('entrar', 'marta@proofchain.test')).output, /Marta/);
    assert.match((await run('enviar', filePath, 'Medições')).output, /Enviado/);
    await registerPendingVersions(prisma);
    assert.match((await run('listar')).output, /Medições\n.*REGISTERED {2}medições\.txt/);

    const { id } = await prisma.document.findFirst();
    const { code, output } = await run('verificar', String(id));
    assert.equal(code, 0, output);
    assert.match(output, /Ficheiro: intacto\nCadeia: válida/);
  });

  test('outro contribuidor não vê nem verifica o documento', async () => {
    const { id } = await prisma.document.findFirst();
    await run('entrar', 'tiago@proofchain.test');
    assert.match((await run('listar')).output, /Sem documentos/);
    const { code, output } = await run('verificar', String(id));
    assert.equal(code, 1);
    assert.match(output, /não encontrado/);
  });

  test('avisa quando o ficheiro foi alterado no servidor', async () => {
    const version = await prisma.version.findFirst();
    await writeFile(storagePath(version.storageKey), 'abd');
    await run('entrar', 'marta@proofchain.test');
    const { code, output } = await run('verificar', String(version.documentId));
    assert.equal(code, 1);
    assert.match(output, /ALTERADO/);
  });
});
