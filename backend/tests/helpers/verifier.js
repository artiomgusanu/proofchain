import { promisify } from 'node:util';
import grpc from '@grpc/grpc-js';
import { createHashServer } from '../../../verifier/src/hashService.js';

// Arranca o serviço gRPC numa porta livre e aponta o worker para ela.
export async function startVerifier() {
  const server = createHashServer();
  const bind = promisify(server.bindAsync.bind(server));
  const port = await bind('127.0.0.1:0', grpc.ServerCredentials.createInsecure());
  process.env.VERIFIER_URL = `127.0.0.1:${port}`;
  return server;
}
