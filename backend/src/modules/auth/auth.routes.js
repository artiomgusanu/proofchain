import { Router } from 'express';
import { asyncHandler } from '../../lib/asyncHandler.js';
import { requireAuth } from '../../middleware/auth.js';
import { loginSchema, registerSchema } from './auth.schemas.js';
import { getCurrentUser, loginUser, registerUser } from './auth.service.js';

export function createAuthRouter({ prisma }) {
  const router = Router();

  router.post(
    '/register',
    asyncHandler(async (req, res) => {
      const data = registerSchema.parse(req.body);
      const result = await registerUser(prisma, data);
      res.status(201).json(result);
    }),
  );

  router.post(
    '/login',
    asyncHandler(async (req, res) => {
      const data = loginSchema.parse(req.body);
      const result = await loginUser(prisma, data);
      res.status(200).json(result);
    }),
  );

  router.get(
    '/me',
    requireAuth,
    asyncHandler(async (req, res) => {
      const result = await getCurrentUser(prisma, req.user.id);
      res.status(200).json(result);
    }),
  );

  return router;
}
