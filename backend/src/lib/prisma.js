import { PrismaClient } from '@prisma/client';
import { getDatabaseUrl } from './env.js';

const databaseUrl = getDatabaseUrl();

export const prisma = new PrismaClient(
  databaseUrl ? { datasources: { db: { url: databaseUrl } } } : undefined,
);
