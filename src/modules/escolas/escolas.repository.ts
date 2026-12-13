import { prisma } from '@/lib/prisma';
import type { Db } from '@/lib/transacao';

// Repository: só lê e grava no banco.

export function buscarEscola(escolaId: string) {
  return prisma.escola.findUnique({ where: { id: escolaId } });
}

export async function slugEmUso(slug: string) {
  const escola = await prisma.escola.findUnique({ where: { slug }, select: { id: true } });
  return escola !== null;
}

export function criarEscola(dados: { nome: string; slug: string; email: string }, db: Db = prisma) {
  return db.escola.create({ data: dados });
}

/** Regras padrão: da escola (professorDonoId vazio) ou de um professor independente. */
export async function criarRegras(
  escolaId: string,
  professorDonoId: string | null,
  db: Db = prisma,
) {
  await db.regras.create({ data: { escolaId, professorDonoId } });
}

export function buscarRegrasDoIndependente(
  escolaId: string,
  professorDonoId: string,
  db: Db = prisma,
) {
  return db.regras.findFirst({ where: { escolaId, professorDonoId } });
}

export async function atualizarDadosEscola(
  escolaId: string,
  dados: {
    nome: string;
    telefone: string | null;
    email: string | null;
    cidade: string | null;
    uf: string | null;
  },
) {
  await prisma.escola.update({ where: { id: escolaId }, data: dados });
}

/** Regras da própria escola (professorDonoId vazio). */
export function buscarRegrasDaEscola(escolaId: string) {
  return prisma.regras.findFirst({ where: { escolaId, professorDonoId: null } });
}

export async function atualizarRegrasDaEscola(
  escolaId: string,
  dados: {
    multaAtiva: boolean;
    multaPercentual: number;
    jurosAtivo: boolean;
    jurosPercentualMes: number;
    reposicaoPrazoDias: number;
    reposicaoLimiteMes: number;
    reposicaoEmDiaSemAula: boolean;
  },
) {
  await prisma.regras.updateMany({ where: { escolaId, professorDonoId: null }, data: dados });
}

export function listarIdsDasEscolasAtivas() {
  return prisma.escola.findMany({ where: { status: 'ATIVA' }, select: { id: true } });
}

export async function atualizarRegrasDoIndependente(
  escolaId: string,
  professorDonoId: string,
  dados: {
    multaAtiva: boolean;
    multaPercentual: number;
    jurosAtivo: boolean;
    jurosPercentualMes: number;
    reposicaoPrazoDias: number;
    reposicaoLimiteMes: number;
    reposicaoEmDiaSemAula: boolean;
  },
) {
  await prisma.regras.updateMany({ where: { escolaId, professorDonoId }, data: dados });
}
