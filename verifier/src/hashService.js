import { createHash } from 'node:crypto';
import grpc from '@grpc/grpc-js';
import protoLoader from '@grpc/proto-loader';
import { HASH_PROTO_PATH } from '@proofchain/integrity';

const { verifier } = grpc.loadPackageDefinition(protoLoader.loadSync(HASH_PROTO_PATH));

// Recebe o ficheiro em blocos e só responde quando o cliente acaba de enviar.
function hashFile(call, callback) {
  const hash = createHash('sha256');
  call.on('data', (chunk) => hash.update(chunk.data));
  call.on('end', () => callback(null, { sha256: hash.digest('hex') }));
}

export function createHashServer() {
  const server = new grpc.Server();
  server.addService(verifier.HashService.service, { HashFile: hashFile });
  return server;
}
