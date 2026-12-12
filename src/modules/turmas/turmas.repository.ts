import { prisma } from '@/lib/prisma';

// Repository: só lê e grava no banco. Toda consulta filtra por escolaId.

export function listarTurmas(escolaId: string) {
  return prisma.turma.findMany({
    where: { escolaId },
    include: { horarios: true },
    orderBy: { nome: 'asc' },
  });
}

export function listarHorariosDasTurmas(escolaId: string, turmaIds: string[]) {
  return prisma.horarioTurma.findMany({
    where: { escolaId, turmaId: { in: turmaIds } },
    include: { turma: { select: { nome: true } } },
  });
}
