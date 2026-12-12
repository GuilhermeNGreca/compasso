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
