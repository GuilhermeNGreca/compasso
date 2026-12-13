import { prisma } from '@/lib/prisma';
import type { Db } from '@/lib/transacao';

// Repository: só lê e grava no banco. Toda consulta filtra por escolaId.

/** Dias sem aula ativos (não retirados), de `desde` em diante. */
export function listarDiasSemAula(escolaId: string, desde: Date) {
  return prisma.diaSemAula.findMany({
    where: { escolaId, arquivadoEm: null, data: { gte: desde } },
    orderBy: { data: 'asc' },
    include: { _count: { select: { reposicoes: { where: { status: { not: 'CANCELADA' } } } } } },
  });
}

export function listarDatasSemAulaEntre(escolaId: string, inicio: Date, fim: Date) {
  return prisma.diaSemAula.findMany({
    where: { escolaId, arquivadoEm: null, data: { gte: inicio, lte: fim } },
    select: { data: true },
  });
}

export function buscarDiaSemAulaAtivoNaData(escolaId: string, data: Date) {
  return prisma.diaSemAula.findFirst({ where: { escolaId, data, arquivadoEm: null } });
}

export function buscarDiaSemAula(escolaId: string, id: string) {
  return prisma.diaSemAula.findFirst({ where: { escolaId, id, arquivadoEm: null } });
}

export function criarDiaSemAula(
  dados: {
    escolaId: string;
    data: Date;
    tipo: 'FERIADO' | 'RECESSO' | 'OUTRO';
    descricao: string | null;
  },
  db: Db = prisma,
) {
  return db.diaSemAula.create({ data: dados });
}

export async function arquivarDiaSemAula(escolaId: string, id: string, db: Db = prisma) {
  await db.diaSemAula.updateMany({ where: { escolaId, id }, data: { arquivadoEm: new Date() } });
}
