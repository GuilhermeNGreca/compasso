import { loadEnvConfig } from '@next/env';
import { defineConfig, env } from 'prisma/config';

// Carrega o .env.local do mesmo jeito que o Next.js faz
loadEnvConfig(process.cwd());

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    // Migrações precisam da conexão direta. O banco criado pela Vercel (Neon) traz as duas:
    // DATABASE_URL (compartilhada, para o sistema) e DATABASE_URL_UNPOOLED (direta).
    url: process.env.DATABASE_URL_UNPOOLED || env('DATABASE_URL'),
  },
});
