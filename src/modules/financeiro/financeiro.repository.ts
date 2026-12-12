import { prisma } from '@/lib/prisma';

// Repository: só lê e grava no banco. Toda consulta filtra por escolaId.

export function listarCobrancas(escolaId: string) {
  return prisma.cobranca.findMany({
    where: { escolaId },
    orderBy: { vencimento: 'desc' },
  });
}
