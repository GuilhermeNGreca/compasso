import type { StatusReposicao } from '@/generated/prisma/client';
import { prisma } from '@/lib/prisma';
import type { Db } from '@/lib/transacao';

// Repository: só lê e grava no banco. Toda consulta filtra por escolaId.

const comTurmas = {
  aluno: { select: { id: true, nome: true } },
  turmaOrigem: {
    select: {
      id: true,
      nome: true,
      modalidadeId: true,
      nivelId: true,
      professorDonoId: true,
      modalidade: { select: { nome: true } },
      nivel: { select: { nome: true } },
    },
  },
  turmaDestino: { select: { id: true, nome: true } },
} as const;

export function listarReposicoes(escolaId: string, status: StatusReposicao[]) {
  return prisma.reposicao.findMany({
    where: { escolaId, status: { in: status } },
    orderBy: [{ expiraEm: 'asc' }, { aluno: { nome: 'asc' } }],
    include: comTurmas,
  });
}

export function buscarReposicao(escolaId: string, id: string) {
  return prisma.reposicao.findFirst({ where: { escolaId, id }, include: comTurmas });
}

export function buscarPorPresenca(presencaFaltaId: string, db: Db = prisma) {
  return db.reposicao.findUnique({ where: { presencaFaltaId } });
}

/** Créditos (não cancelados) do aluno com falta entre as datas: para o limite por mês. */
export function contarCreditosEntre(
  escolaId: string,
  alunoId: string,
  inicio: Date,
  fim: Date,
  db: Db = prisma,
) {
  return db.reposicao.count({
    where: {
      escolaId,
      alunoId,
      dataFalta: { gte: inicio, lte: fim },
      status: { not: 'CANCELADA' },
    },
  });
}

export function criarReposicao(
  dados: {
    escolaId: string;
    alunoId: string;
    turmaOrigemId: string;
    dataFalta: Date;
    expiraEm: Date;
    status: StatusReposicao;
    presencaFaltaId?: string;
    diaSemAulaId?: string;
  },
  db: Db = prisma,
) {
  return db.reposicao.create({ data: dados });
}

export async function atualizarReposicao(
  escolaId: string,
  id: string,
  dados: {
    status: StatusReposicao;
    expiraEm?: Date;
    turmaDestinoId?: string | null;
    dataAgendada?: Date | null;
  },
  db: Db = prisma,
) {
  await db.reposicao.updateMany({ where: { escolaId, id }, data: dados });
}

/** Retirou o dia do calendário: os créditos que ele deu (e ainda não foram usados) caem. */
export async function cancelarCreditosDoDia(
  escolaId: string,
  diaSemAulaId: string,
  db: Db = prisma,
) {
  const { count } = await db.reposicao.updateMany({
    where: { escolaId, diaSemAulaId, status: { in: ['DISPONIVEL', 'AGENDADA'] } },
    data: { status: 'CANCELADA', turmaDestinoId: null, dataAgendada: null },
  });
  return count;
}

export async function expirarVencidas(escolaId: string, hoje: Date) {
  const { count } = await prisma.reposicao.updateMany({
    where: { escolaId, status: 'DISPONIVEL', expiraEm: { lt: hoje } },
    data: { status: 'EXPIRADA' },
  });
  return count;
}

/** Reposições marcadas (agendadas ou já usadas) para as turmas, entre as datas. */
export function listarMarcadasEntre(escolaId: string, turmaIds: string[], inicio: Date, fim: Date) {
  return prisma.reposicao.findMany({
    where: {
      escolaId,
      turmaDestinoId: { in: turmaIds },
      dataAgendada: { gte: inicio, lte: fim },
      status: { in: ['AGENDADA', 'USADA'] },
    },
    include: { aluno: { select: { id: true, nome: true } } },
    orderBy: { aluno: { nome: 'asc' } },
  });
}
