import { z } from 'zod';

const textoOpcional = z
  .string()
  .trim()
  .transform((valor) => (valor === '' ? null : valor));

const emailOpcional = z
  .union([z.literal(''), z.email('Digite um e-mail válido.')])
  .transform((valor) => (valor ? valor.toLowerCase() : null));

const somenteDigitosOpcional = textoOpcional.transform((valor) =>
  valor ? valor.replace(/\D/g, '') : null,
);

const cpfOpcional = somenteDigitosOpcional.refine(
  (valor) => valor === null || valor.length === 11,
  'O CPF precisa ter 11 números.',
);

const dataOpcional = z
  .union([z.literal(''), z.iso.date('Data inválida.')])
  .transform((valor) => (valor === '' ? null : valor));

export const dadosAlunoSchema = z.object({
  nome: z.string().trim().min(2, 'Digite o nome do aluno.'),
  dataNascimento: dataOpcional,
  cpf: cpfOpcional,
  telefone: somenteDigitosOpcional,
  observacoesSaude: textoOpcional,
});

export type DadosAluno = z.infer<typeof dadosAlunoSchema>;

export const novoAlunoSchema = dadosAlunoSchema
  .extend({
    email: emailOpcional,
    // Responsável: nenhum (aluno adulto), um novo, ou um já cadastrado (irmãos)
    responsavelModo: z.enum(['NENHUM', 'NOVO', 'EXISTENTE']),
    responsavelId: textoOpcional,
    responsavelNome: textoOpcional,
    responsavelCpf: somenteDigitosOpcional,
    responsavelEmail: emailOpcional,
    responsavelTelefone: somenteDigitosOpcional,
  })
  .superRefine((dados, ctx) => {
    if (dados.responsavelModo === 'NOVO' && !dados.responsavelNome) {
      ctx.addIssue({
        code: 'custom',
        message: 'Digite o nome do responsável.',
        path: ['responsavelNome'],
      });
    }
    if (
      dados.responsavelModo === 'NOVO' &&
      dados.responsavelCpf &&
      dados.responsavelCpf.length !== 11
    ) {
      ctx.addIssue({
        code: 'custom',
        message: 'O CPF precisa ter 11 números.',
        path: ['responsavelCpf'],
      });
    }
    if (dados.responsavelModo === 'EXISTENTE' && !dados.responsavelId) {
      ctx.addIssue({ code: 'custom', message: 'Escolha o responsável.', path: ['responsavelId'] });
    }
  });

export type NovoAluno = z.infer<typeof novoAlunoSchema>;
