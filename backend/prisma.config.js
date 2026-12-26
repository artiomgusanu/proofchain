import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { defineConfig } from 'prisma/config';

// O .env vive na raiz do repositório e serve a API, o Prisma e o Docker Compose.
const backendDir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(backendDir, '..', '.env'), quiet: true });

export default defineConfig({
  schema: 'prisma/schema.prisma',
});
