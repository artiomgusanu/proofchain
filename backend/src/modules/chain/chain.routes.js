import { Router } from 'express';
import { asyncHandler } from '../../lib/asyncHandler.js';
import { requireAuth } from '../../middleware/auth.js';
import { chainParamsSchema } from './chain.schemas.js';
import { getDocumentChain } from './chain.service.js';

export function createChainRouter({ prisma }) {
  const router = Router();

  router.get(
    '/:id/chain',
    requireAuth,
    asyncHandler(async (req, res) => {
      const { id: documentId } = chainParamsSchema.parse(req.params);
      const result = await getDocumentChain(prisma, {
        documentId,
        user: req.user,
      });

      res.status(200).json(result);
    }),
  );

  return router;
}
