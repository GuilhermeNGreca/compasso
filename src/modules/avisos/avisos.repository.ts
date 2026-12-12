import { prisma } from '@/lib/prisma';

// Repository: só lê e grava no banco. Toda consulta filtra por escolaId.

/** Avisos para a escola toda e para as turmas indicadas. */
export function listarAvisosParaTurmas(escolaId: string, turmaIds: string[]) {
  return prisma.aviso.findMany({
    where: { escolaId, OR: [{ turmaId: null }, { turmaId: { in: turmaIds } }] },
    orderBy: { criadoEm: 'desc' },
    include: { turma: { select: { nome: true } } },
  });
}
