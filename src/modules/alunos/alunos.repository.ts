import { prisma } from '@/lib/prisma';

// Repository: só lê e grava no banco. Toda consulta filtra por escolaId.

export function listarAlunos(escolaId: string) {
  return prisma.aluno.findMany({
    where: { escolaId },
    orderBy: { nome: 'asc' },
  });
}

export function buscarAluno(escolaId: string, alunoId: string) {
  return prisma.aluno.findFirst({ where: { id: alunoId, escolaId } });
}

/** Alunos ativos com a matrícula mais recente e as cobranças em aberto (para a tabela do painel). */
export function listarAlunosComCobrancasEmAberto(escolaId: string) {
  return prisma.aluno.findMany({
    where: { escolaId, status: 'ATIVO' },
    orderBy: { nome: 'asc' },
    include: {
      matriculas: {
        orderBy: { criadoEm: 'desc' },
        take: 1,
        include: { turma: { select: { nome: true } } },
      },
      cobrancas: {
        where: { status: { in: ['PENDENTE', 'ATRASADA'] } },
        orderBy: { vencimento: 'asc' },
        select: { status: true, vencimento: true },
      },
    },
  });
}

/** Alunos ligados a uma pessoa: ela mesma (aluno) ou seus filhos (responsável). */
export function listarAlunosDoUsuario(escolaId: string, usuarioId: string) {
  return prisma.aluno.findMany({
    where: { escolaId, OR: [{ usuarioId }, { responsavel: { usuarioId } }] },
    orderBy: { nome: 'asc' },
    include: {
      matriculas: { where: { status: 'ATIVA' }, select: { turmaId: true } },
    },
  });
}
