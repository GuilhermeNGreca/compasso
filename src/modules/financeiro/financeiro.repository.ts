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
