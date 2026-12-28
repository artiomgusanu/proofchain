import { Router } from 'express';
import { asyncHandler } from '../../lib/asyncHandler.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import { decisionBodySchema, decisionParamsSchema } from './decisions.schemas.js';
import { decideVersion } from './decisions.service.js';

export function createDecisionsRouter({ prisma }) {
  const router = Router();

  router.post(
    '/:id/versions/:number/decision',
    requireAuth,
    requireRole('AUDITOR'),
    asyncHandler(async (req, res) => {
      const { id: documentId, number: versionNumber } = decisionParamsSchema.parse(req.params);
      const { decision, note } = decisionBodySchema.parse(req.body);

      const result = await decideVersion(prisma, {
        documentId,
        versionNumber,
        actorId: req.user.id,
        decision,
        note,
      });

      res.status(201).json(result);
    }),
  );

  return router;
}
