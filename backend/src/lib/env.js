import path from 'node:path';
import dotenv from 'dotenv';

// O .env vive na raiz do repositório e serve a API, o Prisma e o Docker Compose.
dotenv.config({ path: path.join(import.meta.dirname, '..', '..', '..', '.env'), quiet: true });

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    throw new Error('A variável JWT_SECRET não está definida.');
  }
  return secret;
}

export function getJwtExpiresIn() {
  return process.env.JWT_EXPIRES_IN?.trim() || '2h';
}

export function getDatabaseUrl() {
  if (process.env.NODE_ENV === 'test' && process.env.TEST_DATABASE_URL?.trim()) {
    return process.env.TEST_DATABASE_URL.trim();
  }
  return process.env.DATABASE_URL?.trim();
}

export function assertRequiredEnv() {
  const missing = [];
  if (!getDatabaseUrl()) {
    missing.push('DATABASE_URL');
  }
  if (!process.env.JWT_SECRET?.trim()) {
    missing.push('JWT_SECRET');
  }

  if (missing.length > 0) {
    throw new Error(`Faltam variáveis de ambiente obrigatórias: ${missing.join(', ')}`);
  }
}
