import express from 'express';
import { prisma as defaultPrisma } from './lib/prisma.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createAuthRouter } from './modules/auth/auth.routes.js';
import { createChainRouter } from './modules/chain/chain.routes.js';
import { createDecisionsRouter } from './modules/decisions/decisions.routes.js';
import { createDocumentsRouter } from './modules/documents/documents.routes.js';
import { createVerificationsRouter } from './modules/verifications/verifications.routes.js';

export function createApp({ prisma = defaultPrisma } = {}) {
  const app = express();

  app.use(express.json());

  app.get('/health', (_req, res) => res.json({ status: 'ok' }));

  app.use('/api/auth', createAuthRouter({ prisma }));
  app.use('/api/documents', createDecisionsRouter({ prisma }));
  app.use('/api/documents', createChainRouter({ prisma }));
  app.use('/api/documents', createDocumentsRouter({ prisma }));
  app.use('/api/documents', createVerificationsRouter({ prisma }));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export const app = createApp();
