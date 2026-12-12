import type { Prisma } from '@/generated/prisma/client';
import { prisma } from '@/lib/prisma';

/**
 * Conexão com o banco: a normal (`prisma`) ou a de uma transação em andamento.
 * Os Repositories recebem `db` para poderem participar de uma transação aberta pelo Service.
 */
export type Db = typeof prisma | Prisma.TransactionClient;

/** Roda tudo numa transação: se algo falhar, nada é gravado. */
export function emTransacao<T>(trabalho: (tx: Prisma.TransactionClient) => Promise<T>) {
  return prisma.$transaction(trabalho);
}
