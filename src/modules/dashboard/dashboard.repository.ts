import { prisma } from '@/lib/prisma';

// Repository: só lê e grava no banco. Toda consulta filtra por escolaId.

/** Alunos com pelo menos uma matrícula ativa. */
export function contarAlunosAtivos(escolaId: string) {
  return prisma.aluno.count({
    where: { escolaId, matriculas: { some: { status: 'ATIVA' } } },
  });
}

export async function somarRecebidoEntre(escolaId: string, inicio: Date, fim: Date) {
  const resultado = await prisma.cobranca.aggregate({
    where: { escolaId, status: 'PAGA', pagoEm: { gte: inicio, lt: fim } },
    _sum: { valorPagoCentavos: true },
  });
  return resultado._sum.valorPagoCentavos ?? 0;
}

/** Soma das cobranças vencidas e não pagas (marcadas como atrasadas ou pendentes já vencidas). */
export async function somarEmAtraso(escolaId: string, hoje: Date) {
  const resultado = await prisma.cobranca.aggregate({
    where: {
      escolaId,
      OR: [{ status: 'ATRASADA' }, { status: 'PENDENTE', vencimento: { lt: hoje } }],
    },
    _sum: { valorCentavos: true, descontoCentavos: true },
  });
  return (resultado._sum.valorCentavos ?? 0) - (resultado._sum.descontoCentavos ?? 0);
}

export function contarLeadsDesde(escolaId: string, desde: Date) {
  return prisma.lead.count({ where: { escolaId, criadoEm: { gte: desde } } });
}
