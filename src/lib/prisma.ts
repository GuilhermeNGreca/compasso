import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@/generated/prisma/client';

function criarPrisma() {
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
  return new PrismaClient({ adapter });
}

// Instância única: no desenvolvimento o Next recarrega os arquivos várias vezes,
// e sem isso cada recarga abriria uma conexão nova com o banco.
const globalComPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalComPrisma.prisma ?? criarPrisma();

if (process.env.NODE_ENV !== 'production') {
  globalComPrisma.prisma = prisma;
}
