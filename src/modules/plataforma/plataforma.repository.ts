import type { StatusEscola } from '@/generated/prisma/client';
import { prisma } from '@/lib/prisma';

// Repository da plataforma (admin do SaaS): é o único que consulta todas as escolas.

export function listarEscolasComIndependentes() {
  return prisma.escola.findMany({
    orderBy: { nome: 'asc' },
    include: {
      _count: {
        select: { professores: { where: { tipo: 'INDEPENDENTE', ativo: true } } },
      },
    },
  });
}

export function buscarEscolaComIndependentes(escolaId: string) {
  return prisma.escola.findUnique({
    where: { id: escolaId },
    include: {
      _count: {
        select: { professores: { where: { tipo: 'INDEPENDENTE', ativo: true } } },
      },
    },
  });
}

export async function atualizarStatus(escolaId: string, status: StatusEscola) {
  await prisma.escola.update({ where: { id: escolaId }, data: { status } });
}

export async function atualizarLimiteIndependentes(escolaId: string, limite: number) {
  await prisma.escola.update({ where: { id: escolaId }, data: { limiteIndependentes: limite } });
}
