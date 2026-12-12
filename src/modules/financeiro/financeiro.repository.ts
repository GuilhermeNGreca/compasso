import { prisma } from '@/lib/prisma';

// Repository: só lê e grava no banco. Toda consulta filtra por escolaId.

export function listarCobrancas(escolaId: string) {
  return prisma.cobranca.findMany({
    where: { escolaId },
    orderBy: { vencimento: 'desc' },
  });
}

export function listarCobrancasDosAlunos(escolaId: string, alunoIds: string[]) {
  return prisma.cobranca.findMany({
    where: { escolaId, alunoId: { in: alunoIds }, status: { not: 'CANCELADA' } },
    orderBy: [{ vencimento: 'desc' }, { criadoEm: 'asc' }],
    include: { aluno: { select: { nome: true } } },
  });
}

/** Cobranças vencidas e não pagas de um aluno (antes da data informada). */
export function listarCobrancasVencidasDoAluno(escolaId: string, alunoId: string, antesDe: Date) {
  return prisma.cobranca.findMany({
    where: {
      escolaId,
      alunoId,
      status: { in: ['PENDENTE', 'ATRASADA'] },
      vencimento: { lt: antesDe },
    },
    select: { valorCentavos: true, descontoCentavos: true },
  });
}
