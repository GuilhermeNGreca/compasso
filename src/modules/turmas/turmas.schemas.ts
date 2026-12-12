import { z } from 'zod';

export const modalidadeSchema = z.object({
  nome: z.string().trim().min(2, 'Digite o nome da modalidade.'),
  descricao: z
    .string()
    .trim()
    .transform((valor) => (valor === '' ? null : valor)),
});

export const nivelSchema = z.object({
  nome: z.string().trim().min(1, 'Digite o nome do nível.'),
  ordem: z.coerce
    .number({ error: 'Digite a ordem do nível.' })
    .int('A ordem é um número inteiro.')
    .min(0, 'A ordem não pode ser negativa.'),
});
