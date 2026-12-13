import { z } from 'zod';

export const diaSemAulaSchema = z.object({
  data: z.iso.date('Escolha a data.'),
  tipo: z.enum(['FERIADO', 'RECESSO', 'OUTRO'], 'Escolha o tipo.'),
  descricao: z
    .string()
    .trim()
    .max(80, 'Descrição com no máximo 80 letras.')
    .transform((v) => v || null),
});

export type DadosDiaSemAula = z.infer<typeof diaSemAulaSchema>;

export const NOMES_TIPO_DIA = {
  FERIADO: 'Feriado',
  RECESSO: 'Recesso',
  OUTRO: 'Sem aula',
} as const;
