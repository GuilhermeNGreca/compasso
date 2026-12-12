import { z } from 'zod';

export const alterarStatusSchema = z.object({
  escolaId: z.uuid(),
  status: z.enum(['ATIVA', 'BLOQUEADA']),
});

export const alterarLimiteSchema = z.object({
  escolaId: z.uuid(),
  limite: z.coerce
    .number({ error: 'Digite um número.' })
    .int('Use um número inteiro.')
    .min(0, 'O limite não pode ser negativo.')
    .max(100, 'O limite máximo é 100.'),
});
