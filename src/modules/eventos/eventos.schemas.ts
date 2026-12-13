import { z } from 'zod';
import { lerReaisEmCentavos } from '@/lib/format';

export const eventoSchema = z
  .object({
    nome: z.string().trim().min(3, 'Nome com pelo menos 3 letras.').max(100, 'Nome muito longo.'),
    data: z.iso.date('Escolha a data do evento.'),
    hora: z.string().regex(/^\d\d:\d\d$/, 'Escolha o horário do evento.'),
    local: z
      .string()
      .trim()
      .max(100, 'Local muito longo.')
      .transform((v) => v || null),
    descricao: z
      .string()
      .trim()
      .max(500, 'Descrição muito longa.')
      .transform((v) => v || null),
    // Em reais ("80,00"); vazio = gratuito
    valorCentavos: z.string().transform((v, ctx) => {
      if (v.trim() === '') return 0;
      const centavos = lerReaisEmCentavos(v);
      if (centavos === null) {
        ctx.addIssue({ code: 'custom', message: 'Digite o valor em reais, ex.: 80,00.' });
        return z.NEVER;
      }
      return centavos;
    }),
    vencimento: z.union([z.literal(''), z.iso.date()]).transform((v) => v || null),
  })
  .refine((d) => d.valorCentavos === 0 || d.vencimento, {
    message: 'Evento pago precisa de vencimento da cobrança.',
  });

export type DadosEvento = z.infer<typeof eventoSchema>;
