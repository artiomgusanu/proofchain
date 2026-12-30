import { z } from 'zod';

export const verificationParamsSchema = z.object({
  id: z.coerce
    .number({ error: 'O identificador do documento tem de ser numérico.' })
    .int('O identificador do documento tem de ser um número inteiro.')
    .positive('O identificador do documento tem de ser positivo.'),
  number: z.coerce
    .number({ error: 'O número da versão tem de ser numérico.' })
    .int('O número da versão tem de ser um número inteiro.')
    .positive('O número da versão tem de ser positivo.'),
});
