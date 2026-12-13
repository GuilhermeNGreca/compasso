import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { nextCookies } from 'better-auth/next-js';
import { enderecoDoSistema } from '@/lib/endereco';
import { prisma } from '@/lib/prisma';

// Configuração do login (Better Auth) com e-mail e senha.
// As tabelas têm nomes em português, então dizemos ao Better Auth como elas se chamam.
export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL || enderecoDoSistema(),
  database: prismaAdapter(prisma, { provider: 'postgresql' }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },
  user: {
    modelName: 'usuario',
    fields: {
      name: 'nome',
      emailVerified: 'emailVerificado',
      image: 'imagem',
      createdAt: 'criadoEm',
      updatedAt: 'atualizadoEm',
    },
    additionalFields: {
      ehAdminPlataforma: { type: 'boolean', defaultValue: false, input: false },
      precisaTrocarSenha: { type: 'boolean', defaultValue: false, input: false },
    },
  },
  session: {
    modelName: 'sessao',
    fields: {
      userId: 'usuarioId',
      expiresAt: 'expiraEm',
      createdAt: 'criadoEm',
      updatedAt: 'atualizadoEm',
    },
    additionalFields: {
      escolaAtualId: { type: 'string', required: false, input: false },
    },
  },
  account: {
    modelName: 'conta',
    fields: {
      userId: 'usuarioId',
      createdAt: 'criadoEm',
      updatedAt: 'atualizadoEm',
    },
  },
  verification: {
    modelName: 'verificacao',
    fields: {
      expiresAt: 'expiraEm',
      createdAt: 'criadoEm',
      updatedAt: 'atualizadoEm',
    },
  },
  advanced: {
    database: { generateId: 'uuid' },
  },
  // Permite que as Server Actions gravem o cookie de login
  plugins: [nextCookies()],
});
