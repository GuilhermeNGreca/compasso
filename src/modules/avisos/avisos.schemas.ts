import { z } from 'zod';

export const avisoSchema = z.object({
  titulo: z
    .string()
    .trim()
    .min(3, 'Título com pelo menos 3 letras.')
    .max(80, 'Título com no máximo 80 letras.'),
  mensagem: z
    .string()
    .trim()
    .min(3, 'Escreva a mensagem.')
    .max(1000, 'Mensagem com no máximo 1000 letras.'),
  // Vazio = escola toda
  turmaId: z.union([z.literal(''), z.uuid('Turma inválida.')]).transform((v) => v || null),
});

export type DadosAviso = z.infer<typeof avisoSchema>;
