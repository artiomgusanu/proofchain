import { z } from 'zod';

export const decisionParamsSchema = z.object({
  id: z.coerce
    .number({ error: 'O identificador do documento tem de ser numérico.' })
    .int('O identificador do documento tem de ser um número inteiro.')
    .positive('O identificador do documento tem de ser positivo.'),
  number: z.coerce
    .number({ error: 'O número da versão tem de ser numérico.' })
    .int('O número da versão tem de ser um número inteiro.')
    .positive('O número da versão tem de ser positivo.'),
});

export const decisionBodySchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED'], {
    error: 'A decisão deve ser APPROVED ou REJECTED.',
  }),
  note: z
    .string({ error: 'A nota tem de ser texto.' })
    .trim()
    .max(1000, 'A nota não pode exceder 1000 caracteres.')
    .optional()
    .nullable(),
});
