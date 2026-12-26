import grpc from '@grpc/grpc-js';

// Ainda sem métodos: o contrato .proto está por definir.
const address = process.env.VERIFIER_LISTEN ?? '127.0.0.1:50051';
const server = new grpc.Server();

server.bindAsync(address, grpc.ServerCredentials.createInsecure(), (err) => {
  if (err) throw err;
  console.log(`Serviço gRPC em ${address}`);
});
