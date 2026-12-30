import { createReadStream } from 'node:fs';
import grpc from '@grpc/grpc-js';
import protoLoader from '@grpc/proto-loader';
import { HASH_PROTO_PATH } from '@proofchain/integrity';

const { verifier } = grpc.loadPackageDefinition(protoLoader.loadSync(HASH_PROTO_PATH));

// Envia o ficheiro em blocos ao serviço gRPC e devolve o SHA-256.
export function hashFile(filePath) {
  const client = new verifier.HashService(
    process.env.VERIFIER_URL ?? '127.0.0.1:50051',
    grpc.credentials.createInsecure(),
  );

  return new Promise((resolve, reject) => {
    const file = createReadStream(filePath);

    // Sem prazo, um serviço bloqueado parava o worker para sempre.
    const call = client.HashFile({ deadline: Date.now() + 30_000 }, (err, res) => {
      file.destroy();
      if (err) reject(err);
      else resolve(res.sha256);
    });

    // O pipe não serve, porque cada bloco tem de ir dentro de uma mensagem FileChunk.
    file.on('data', (data) => {
      if (!call.write({ data })) {
        file.pause();
        call.once('drain', () => file.resume());
      }
    });
    file.on('end', () => call.end());
    file.on('error', (err) => {
      reject(err);
      call.cancel();
    });
  }).finally(() => client.close());
}
