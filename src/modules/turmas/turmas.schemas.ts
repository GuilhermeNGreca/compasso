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

const idOpcional = z
  .union([z.literal(''), z.uuid()])
  .transform((valor) => (valor === '' ? null : valor));

const idadeOpcional = z
  .string()
  .trim()
  .transform((valor) => (valor === '' ? null : Number(valor)))
  .pipe(
    z
      .number({ error: 'Idade inválida.' })
      .int('A idade é um número inteiro.')
      .min(0, 'A idade não pode ser negativa.')
      .max(100, 'Idade inválida.')
      .nullable(),
  );

const hora = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Horário inválido.');

export const turmaSchema = z
  .object({
    nome: z.string().trim().min(2, 'Digite o nome da turma.'),
    modalidadeId: z.uuid('Escolha a modalidade.'),
    nivelId: idOpcional,
    professorId: idOpcional,
    professorDonoId: idOpcional,
    capacidade: z.coerce
      .number({ error: 'Digite a capacidade.' })
      .int('A capacidade é um número inteiro.')
      .min(1, 'A capacidade precisa ser de pelo menos 1 aluno.')
      .max(500, 'Capacidade muito alta.'),
    idadeMin: idadeOpcional,
    idadeMax: idadeOpcional,
    horarios: z.array(
      z.object({
        diaSemana: z.coerce.number().int().min(0).max(6),
        horaInicio: hora,
        horaFim: hora,
      }),
    ),
  })
  .refine((t) => t.idadeMin === null || t.idadeMax === null || t.idadeMin <= t.idadeMax, {
    message: 'A idade mínima não pode ser maior que a máxima.',
  });

export type DadosTurmaForm = z.infer<typeof turmaSchema>;
