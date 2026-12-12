import { z } from 'zod';

const percentual = z.coerce
  .number({ error: 'Digite o percentual do professor.' })
  .int('O percentual é um número inteiro.')
  .min(0, 'O percentual vai de 0 a 100.')
  .max(100, 'O percentual vai de 0 a 100.');

export const novoProfessorSchema = z.object({
  nome: z.string().trim().min(2, 'Digite o nome do professor.'),
  email: z.email('Digite um e-mail válido.').transform((v) => v.toLowerCase()),
  telefone: z
    .string()
    .trim()
    .transform((valor) => (valor === '' ? null : valor.replace(/\D/g, ''))),
  tipo: z.enum(['CONTRATADO', 'INDEPENDENTE']),
  percentualProfessor: percentual,
});

export type NovoProfessor = z.infer<typeof novoProfessorSchema>;

export const tipoProfessorSchema = z.object({
  professorId: z.uuid(),
  tipo: z.enum(['CONTRATADO', 'INDEPENDENTE']),
  percentualProfessor: percentual,
});
