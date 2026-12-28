import { z } from 'zod';

export const chainParamsSchema = z.object({
  id: z.coerce
    .number({ error: 'O identificador do documento tem de ser numérico.' })
    .int('O identificador do documento tem de ser um número inteiro.')
    .positive('O identificador do documento tem de ser positivo.'),
});
