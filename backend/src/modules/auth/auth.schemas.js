import { z } from 'zod';

export const registerSchema = z.object({
  name: z
    .string({ error: 'O nome é obrigatório.' })
    .trim()
    .min(2, 'O nome deve ter pelo menos 2 caracteres.')
    .max(120, 'O nome não pode exceder 120 caracteres.'),
  email: z
    .string({ error: 'O email é obrigatório.' })
    .trim()
    .toLowerCase()
    .email('Introduza um endereço de email válido.')
    .max(255, 'O email não pode exceder 255 caracteres.'),
  password: z
    .string({ error: 'A palavra-passe é obrigatória.' })
    .min(8, 'A palavra-passe deve ter pelo menos 8 caracteres.')
    .max(128, 'A palavra-passe não pode exceder 128 caracteres.'),
});

export const loginSchema = z.object({
  email: z
    .string({ error: 'O email é obrigatório.' })
    .trim()
    .toLowerCase()
    .email('Introduza um endereço de email válido.'),
  password: z
    .string({ error: 'A palavra-passe é obrigatória.' })
    .min(1, 'A palavra-passe é obrigatória.'),
});
