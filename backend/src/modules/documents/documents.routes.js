import { Router } from 'express';
import multer from 'multer';
import { asyncHandler } from '../../lib/asyncHandler.js';
import { AppError, badRequest } from '../../lib/errors.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import { createDocumentSchema, documentParamsSchema } from './documents.schemas.js';
import { createDocument, getDocument, listDocuments } from './documents.service.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  defParamCharset: 'utf8', // mantém os acentos no nome do ficheiro
}).single('file');

// Lê o ficheiro do pedido e traduz os erros do multer para o formato da API.
function receiveFile(req, res, next) {
  upload(req, res, (err) => {
    if (err?.code === 'LIMIT_FILE_SIZE') {
      return next(new AppError(413, 'Ficheiro demasiado grande', 'O limite é de 10 MB.'));
    }
    if (err || !req.file) {
      return next(badRequest('Envie um ficheiro no campo "file".'));
    }
    return next();
  });
}

export function createDocumentsRouter({ prisma }) {
  const router = Router();

  router.get(
    '/',
    requireAuth,
    asyncHandler(async (req, res) => {
      const documents = await listDocuments(prisma, req.user);
      res.json({ documents });
    }),
  );

  router.get(
    '/:id',
    requireAuth,
    asyncHandler(async (req, res) => {
      const { id: documentId } = documentParamsSchema.parse(req.params);
      res.json(await getDocument(prisma, { documentId, user: req.user }));
    }),
  );

  router.post(
    '/',
    requireAuth,
    requireRole('CONTRIBUTOR'),
    receiveFile,
    asyncHandler(async (req, res) => {
      const { name } = createDocumentSchema.parse(req.body);
      const document = await createDocument(prisma, {
        ownerId: req.user.id,
        name,
        file: req.file,
      });
      // 202: o documento foi aceite, mas o worker ainda vai calcular o hash.
      res.status(202).json(document);
    }),
  );

  return router;
}
