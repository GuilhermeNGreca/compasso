import { z } from 'zod';

const opcional = (max: number, rotulo: string) =>
  z
    .string()
    .trim()
    .max(max, `${rotulo} com no máximo ${max} letras.`)
    .transform((v) => v || null);

export const ORIGENS = ['Instagram', 'Indicação', 'Site', 'Panfleto', 'Passou na frente', 'Outro'];

export const leadSchema = z
  .object({
    nome: z.string().trim().min(3, 'Nome com pelo menos 3 letras.').max(100, 'Nome muito longo.'),
    telefone: z
      .string()
      .transform((v) => v.replace(/\D/g, ''))
      .refine(
        (v) => v === '' || v.length === 10 || v.length === 11,
        'Telefone com DDD, ex.: (41) 98765-4321.',
      )
      .transform((v) => v || null),
    email: z.union([z.literal(''), z.email('E-mail inválido.')]).transform((v) => v || null),
    modalidadeInteresse: opcional(60, 'Modalidade'),
    origem: opcional(40, 'Origem'),
    observacoes: opcional(500, 'Observações'),
  })
  .refine((d) => d.telefone || d.email, 'Informe telefone ou e-mail para o contato.');

export type DadosLead = z.infer<typeof leadSchema>;

export const NOMES_STATUS_LEAD = {
  NOVO: 'Novo',
  CONTATADO: 'Contatado',
  AULA_EXPERIMENTAL: 'Aula experimental',
  MATRICULADO: 'Virou aluno',
  PERDIDO: 'Perdido',
} as const;

export const CORES_STATUS_LEAD = {
  NOVO: 'violet',
  CONTATADO: 'blue',
  AULA_EXPERIMENTAL: 'yellow',
  MATRICULADO: 'green',
  PERDIDO: 'gray',
} as const;
