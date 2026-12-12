import { z } from 'zod';

export const cadastroEscolaSchema = z.object({
  nomeEscola: z.string().trim().min(2, 'Digite o nome da escola.'),
  nomeDono: z.string().trim().min(2, 'Digite seu nome.'),
  email: z.email('Digite um e-mail válido.'),
  senha: z.string().min(8, 'A senha precisa ter pelo menos 8 caracteres.'),
});

export type CadastroEscola = z.infer<typeof cadastroEscolaSchema>;
