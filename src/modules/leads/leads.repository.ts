import type { StatusLead } from '@/generated/prisma/client';
import { prisma } from '@/lib/prisma';

// Repository: só lê e grava no banco. Toda consulta filtra por escolaId.

const comTurma = { turmaExperimental: { select: { id: true, nome: true } } } as const;

export function listarLeads(escolaId: string, status: StatusLead | null) {
  return prisma.lead.findMany({
    where: { escolaId, ...(status ? { status } : {}) },
    orderBy: { criadoEm: 'desc' },
    include: comTurma,
  });
}

export async function contarPorStatus(escolaId: string) {
  const grupos = await prisma.lead.groupBy({
    by: ['status'],
    where: { escolaId },
    _count: { _all: true },
  });
  return grupos.map((g) => ({ status: g.status, total: g._count._all }));
}

export function buscarLead(escolaId: string, id: string) {
  return prisma.lead.findFirst({ where: { escolaId, id }, include: comTurma });
}

type DadosLead = {
  nome: string;
  telefone: string | null;
  email: string | null;
  modalidadeInteresse: string | null;
  origem: string | null;
  observacoes: string | null;
};

export function criarLead(escolaId: string, dados: DadosLead) {
  return prisma.lead.create({ data: { escolaId, ...dados } });
}

export async function atualizarLead(
  escolaId: string,
  id: string,
  dados: Partial<DadosLead> & {
    status?: StatusLead;
    dataAulaExperimental?: Date | null;
    turmaExperimentalId?: string | null;
    motivoPerda?: string | null;
    alunoId?: string | null;
  },
) {
  await prisma.lead.updateMany({ where: { escolaId, id }, data: dados });
}

/** Aulas experimentais marcadas entre dois instantes, numa turma. */
export function listarExperimentaisEntre(
  escolaId: string,
  turmaId: string,
  inicio: Date,
  fim: Date,
) {
  return prisma.lead.findMany({
    where: {
      escolaId,
      turmaExperimentalId: turmaId,
      status: 'AULA_EXPERIMENTAL',
      dataAulaExperimental: { gte: inicio, lt: fim },
    },
    orderBy: { nome: 'asc' },
    select: { id: true, nome: true, telefone: true },
  });
}
