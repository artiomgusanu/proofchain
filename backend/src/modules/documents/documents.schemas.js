import { z } from 'zod';

export const documentParamsSchema = z.object({
  id: z.coerce
    .number({ error: 'O identificador do documento tem de ser numérico.' })
    .int('O identificador do documento tem de ser um número inteiro.')
    .positive('O identificador do documento tem de ser positivo.'),
});

export const createDocumentSchema = z.object({
  name: z
    .string({ error: 'O nome do documento é obrigatório.' })
    .trim()
    .min(1, 'O nome do documento é obrigatório.')
    .max(200, 'O nome não pode exceder 200 caracteres.'),
});
