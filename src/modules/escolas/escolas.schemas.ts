import { z } from 'zod';

export const cadastroEscolaSchema = z.object({
  nomeEscola: z.string().trim().min(2, 'Digite o nome da escola.'),
  nomeDono: z.string().trim().min(2, 'Digite seu nome.'),
  email: z.email('Digite um e-mail válido.'),
  senha: z.string().min(8, 'A senha precisa ter pelo menos 8 caracteres.'),
});

export type CadastroEscola = z.infer<typeof cadastroEscolaSchema>;

/** Campo de texto opcional: vazio vira null. */
const textoOpcional = z
  .string()
  .trim()
  .transform((valor) => (valor === '' ? null : valor));

export const dadosEscolaSchema = z.object({
  nome: z.string().trim().min(2, 'Digite o nome da escola.'),
  telefone: textoOpcional.transform((valor) => (valor ? valor.replace(/\D/g, '') : null)),
  email: z.union([z.literal(''), z.email('Digite um e-mail válido.')]).transform((v) => v || null),
  cidade: textoOpcional,
  uf: textoOpcional
    .transform((valor) => (valor ? valor.toUpperCase() : null))
    .refine(
      (valor) => valor === null || /^[A-Z]{2}$/.test(valor),
      'Use a sigla do estado, ex.: PR.',
    ),
});

export type DadosEscola = z.infer<typeof dadosEscolaSchema>;

/** Checkbox do formulário: marcado envia "on", desmarcado não envia nada. */
const marcado = z.preprocess((valor) => valor === 'on', z.boolean());

const inteiro = (min: number, max: number, nome: string) =>
  z.coerce
    .number({ error: `Digite um número em ${nome}.` })
    .int(`${nome}: use um número inteiro.`)
    .min(min, `${nome}: o mínimo é ${min}.`)
    .max(max, `${nome}: o máximo é ${max}.`);

export const regrasSchema = z.object({
  multaAtiva: marcado,
  multaPercentual: inteiro(0, 100, 'Multa'),
  jurosAtivo: marcado,
  jurosPercentualMes: inteiro(0, 100, 'Juros'),
  reposicaoPrazoDias: inteiro(1, 365, 'Validade da reposição'),
  reposicaoLimiteMes: inteiro(0, 31, 'Reposições por mês'),
  reposicaoEmDiaSemAula: marcado,
});

export type DadosRegras = z.infer<typeof regrasSchema>;

/** Lê o formulário de regras (usado pela escola e pelo professor independente). */
export function lerRegras(dados: FormData) {
  return regrasSchema.safeParse({
    multaAtiva: dados.get('multaAtiva'),
    multaPercentual: dados.get('multaPercentual') || 0,
    jurosAtivo: dados.get('jurosAtivo'),
    jurosPercentualMes: dados.get('jurosPercentualMes') || 0,
    reposicaoPrazoDias: dados.get('reposicaoPrazoDias'),
    reposicaoLimiteMes: dados.get('reposicaoLimiteMes'),
    reposicaoEmDiaSemAula: dados.get('reposicaoEmDiaSemAula'),
  });
}
