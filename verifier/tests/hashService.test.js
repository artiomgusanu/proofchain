import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { promisify } from 'node:util';
import grpc from '@grpc/grpc-js';
import protoLoader from '@grpc/proto-loader';
import { HASH_PROTO_PATH } from '@proofchain/integrity';
import { createHashServer } from '../src/hashService.js';

const { verifier } = grpc.loadPackageDefinition(protoLoader.loadSync(HASH_PROTO_PATH));
const SHA256_ABC = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
const SHA256_EMPTY = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';

const server = createHashServer();
let client;

// Envia cada texto como um bloco e devolve o hash recebido.
function hashChunks(chunks) {
  return new Promise((resolve, reject) => {
    const call = client.HashFile((err, res) => (err ? reject(err) : resolve(res.sha256)));
    for (const chunk of chunks) call.write({ data: Buffer.from(chunk) });
    call.end();
  });
}

before(async () => {
  const bind = promisify(server.bindAsync.bind(server));
  const port = await bind('127.0.0.1:0', grpc.ServerCredentials.createInsecure());
  client = new verifier.HashService(`127.0.0.1:${port}`, grpc.credentials.createInsecure());
});

after(() => {
  client.close();
  server.forceShutdown();
});

test('junta os blocos pela ordem e devolve o sha256', async () => {
  assert.equal(await hashChunks(['a', 'bc']), SHA256_ABC);
});

test('um ficheiro vazio também tem hash', async () => {
  assert.equal(await hashChunks([]), SHA256_EMPTY);
});

test('um pedido cancelado a meio não impede os seguintes', async () => {
  await assert.rejects(
    new Promise((resolve, reject) => {
      const call = client.HashFile((err, res) => (err ? reject(err) : resolve(res)));
      call.write({ data: Buffer.from('a') });
      call.cancel();
    }),
    { code: grpc.status.CANCELLED },
  );
  assert.equal(await hashChunks(['abc']), SHA256_ABC);
});
