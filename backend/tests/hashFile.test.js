import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { hashFile } from '../src/lib/hashFile.js';
import { startVerifier } from './helpers/verifier.js';

describe('hashFile: calcular o hash por gRPC', () => {
  let verifier;
  let dir;
  let filePath;

  before(async () => {
    verifier = await startVerifier();
    dir = await mkdtemp(path.join(os.tmpdir(), 'proofchain-'));
    filePath = path.join(dir, 'ficheiro');
  });

  after(async () => {
    verifier.forceShutdown();
    await rm(dir, { recursive: true, force: true });
  });

  test('um ficheiro de 10 MB, enviado em blocos, dá o hash certo', async () => {
    const content = randomBytes(10 * 1024 * 1024);
    await writeFile(filePath, content);
    assert.equal(await hashFile(filePath), createHash('sha256').update(content).digest('hex'));
  });

  test('falha com ENOENT se o ficheiro não existir', async () => {
    await assert.rejects(hashFile(path.join(dir, 'nao-existe')), { code: 'ENOENT' });
  });

  test('falha se o serviço estiver desligado', async () => {
    await writeFile(filePath, 'abc');
    verifier.forceShutdown();
    await assert.rejects(hashFile(filePath));
  });
});
