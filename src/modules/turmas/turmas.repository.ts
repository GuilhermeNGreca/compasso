import { prisma } from '@/lib/prisma';

// Repository: só lê e grava no banco. Toda consulta filtra por escolaId.

export function listarTurmas(escolaId: string) {
  return prisma.turma.findMany({
    where: { escolaId },
    include: { horarios: true },
    orderBy: { nome: 'asc' },
  });
}
