import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

// Função local, até o serviço gRPC estar pronto. Só este ficheiro muda quando se passar a HashFile.
export async function hashFile(filePath) {
  const content = await readFile(filePath);
  return createHash('sha256').update(content).digest('hex');
}
