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
    url: env('DATABASE_URL'),
  },
});
