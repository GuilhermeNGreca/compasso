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
