import { Router } from 'express';
import { asyncHandler } from '../../lib/asyncHandler.js';
import { requireAuth } from '../../middleware/auth.js';
import { verificationParamsSchema } from './verifications.schemas.js';
import { requestVerification } from './verifications.service.js';

export function createVerificationsRouter({ prisma }) {
  const router = Router();

  router.post(
    '/:id/versions/:number/verifications',
    requireAuth,
    asyncHandler(async (req, res) => {
      const { id: documentId, number } = verificationParamsSchema.parse(req.params);
      await requestVerification(prisma, { documentId, number, user: req.user });
      // 202: o pedido ficou na fila, e o worker ainda vai comparar o ficheiro.
      res.status(202).json({ status: 'queued' });
    }),
  );

  return router;
}
