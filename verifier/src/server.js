import grpc from '@grpc/grpc-js';
import { createHashServer } from './hashService.js';

const address = process.env.VERIFIER_LISTEN ?? '127.0.0.1:50051';

createHashServer().bindAsync(address, grpc.ServerCredentials.createInsecure(), (err) => {
  if (err) throw err;
  console.log(`Serviço gRPC em ${address}`);
});
