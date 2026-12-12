import { z } from 'zod';
import { lerReaisEmCentavos } from '@/lib/format';

const reais = (mensagem: string) =>
  z
    .string()
    .transform((texto) => (texto.trim() === '' ? 0 : lerReaisEmCentavos(texto)))
    .refine((centavos) => centavos !== null, mensagem)
    .transform((centavos) => centavos ?? 0);

const idOpcional = z
  .union([z.literal(''), z.uuid()])
  .transform((valor) => (valor === '' ? null : valor));

const textoOpcional = z
  .string()
  .trim()
  .transform((valor) => (valor === '' ? null : valor));

export const planoSchema = z.object({
  nome: z.string().trim().min(2, 'Digite o nome do plano.'),
  valorCentavos: reais('Digite o valor em reais, por exemplo 160,00.').refine(
    (centavos) => centavos > 0,
    'O valor do plano precisa ser maior que zero.',
  ),
  periodicidade: z.enum(['MENSAL', 'TRIMESTRAL', 'SEMESTRAL', 'ANUAL']),
  professorDonoId: idOpcional,
});

export type DadosPlano = z.infer<typeof planoSchema>;

export const matriculaSchema = z.object({
  alunoId: z.uuid('Escolha o aluno.'),
  turmaId: z.uuid('Escolha a turma.'),
  planoId: z.uuid('Escolha o plano.'),
  diaVencimento: z.coerce
    .number({ error: 'Escolha o dia do vencimento.' })
    .int()
    .min(1, 'O vencimento vai do dia 1 ao 28.')
    .max(28, 'O vencimento vai do dia 1 ao 28.'),
  descontoCentavos: reais('Digite o desconto em reais, por exemplo 20,00.'),
  dataInicio: z.iso.date('Data de início inválida.'),
});

export type DadosMatricula = z.infer<typeof matriculaSchema>;

export const motivoSchema = textoOpcional;
