import { z } from 'zod';
import { lerReaisEmCentavos } from '@/lib/format';

export const mesSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Mês inválido.');

export const baixaSchema = z.object({
  cobrancaId: z.uuid('Cobrança inválida.'),
  metodo: z.enum(['DINHEIRO', 'PIX', 'CARTAO', 'BOLETO'], {
    error: 'Escolha a forma de pagamento.',
  }),
});

export const despesaSchema = z.object({
  descricao: z.string().trim().min(2, 'Descreva a despesa.'),
  categoria: z.string().trim().min(2, 'Escolha a categoria.'),
  valorCentavos: z
    .string()
    .transform((texto) => lerReaisEmCentavos(texto))
    .refine(
      (centavos) => centavos !== null && centavos > 0,
      'Digite o valor em reais, por exemplo 350,00.',
    )
    .transform((centavos) => centavos ?? 0),
  data: z.iso.date('Data inválida.'),
});
