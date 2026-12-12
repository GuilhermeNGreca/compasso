import { z } from 'zod';

export const loginSchema = z.object({
  email: z.email('Digite um e-mail válido.'),
  senha: z.string().min(1, 'Digite sua senha.'),
});

export const trocarSenhaSchema = z
  .object({
    senhaAtual: z.string().min(1, 'Digite a senha atual.'),
    novaSenha: z.string().min(8, 'A nova senha precisa ter pelo menos 8 caracteres.'),
    confirmacao: z.string(),
  })
  .refine((dados) => dados.novaSenha === dados.confirmacao, {
    message: 'A confirmação não é igual à nova senha.',
    path: ['confirmacao'],
  });
