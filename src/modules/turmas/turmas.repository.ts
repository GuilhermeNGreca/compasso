import { prisma } from '@/lib/prisma';
import type { Db } from '@/lib/transacao';

// Repository: só lê e grava no banco. Toda consulta filtra por escolaId.

export function listarTurmas(escolaId: string) {
  return prisma.turma.findMany({
    where: { escolaId },
    include: { horarios: true },
    orderBy: { nome: 'asc' },
  });
}

export function listarHorariosDasTurmas(escolaId: string, turmaIds: string[]) {
  return prisma.horarioTurma.findMany({
    where: { escolaId, turmaId: { in: turmaIds } },
    include: { turma: { select: { nome: true } } },
  });
}

export function listarModalidadesComNiveis(escolaId: string) {
  return prisma.modalidade.findMany({
    where: { escolaId },
    orderBy: { nome: 'asc' },
    include: { niveis: { orderBy: [{ ordem: 'asc' }, { nome: 'asc' }] } },
  });
}

export function buscarModalidade(escolaId: string, modalidadeId: string) {
  return prisma.modalidade.findFirst({ where: { id: modalidadeId, escolaId } });
}

export async function criarModalidade(
  escolaId: string,
  dados: { nome: string; descricao: string | null },
) {
  await prisma.modalidade.create({ data: { escolaId, ...dados } });
}

/** Devolve quantas linhas mudou: 0 quer dizer que a modalidade não é desta escola. */
export async function atualizarModalidade(
  escolaId: string,
  modalidadeId: string,
  dados: { nome: string; descricao: string | null },
) {
  const resultado = await prisma.modalidade.updateMany({
    where: { id: modalidadeId, escolaId },
    data: dados,
  });
  return resultado.count;
}

export async function criarNivel(
  escolaId: string,
  modalidadeId: string,
  dados: { nome: string; ordem: number },
) {
  await prisma.nivel.create({ data: { escolaId, modalidadeId, ...dados } });
}

export async function atualizarNivel(
  escolaId: string,
  nivelId: string,
  dados: { nome: string; ordem: number },
) {
  const resultado = await prisma.nivel.updateMany({
    where: { id: nivelId, escolaId },
    data: dados,
  });
  return resultado.count;
}

const DETALHES_DA_TURMA = {
  modalidade: { select: { nome: true } },
  nivel: { select: { nome: true } },
  professor: { select: { nome: true } },
  professorDono: { select: { nome: true } },
  horarios: true,
  _count: { select: { matriculas: { where: { status: 'ATIVA' as const } } } },
};

export function listarTurmasDetalhadas(escolaId: string) {
  return prisma.turma.findMany({
    where: { escolaId },
    orderBy: [{ ativa: 'desc' }, { nome: 'asc' }],
    include: DETALHES_DA_TURMA,
  });
}

export function buscarTurmaDetalhada(escolaId: string, turmaId: string) {
  return prisma.turma.findFirst({ where: { id: turmaId, escolaId }, include: DETALHES_DA_TURMA });
}

export function buscarNivel(escolaId: string, nivelId: string) {
  return prisma.nivel.findFirst({ where: { id: nivelId, escolaId } });
}

export function contarMatriculasAtivasDaTurma(escolaId: string, turmaId: string) {
  return prisma.matricula.count({ where: { escolaId, turmaId, status: 'ATIVA' } });
}

type DadosTurma = {
  nome: string;
  modalidadeId: string;
  nivelId: string | null;
  professorId: string | null;
  professorDonoId: string | null;
  capacidade: number;
  idadeMin: number | null;
  idadeMax: number | null;
};

type Horario = { diaSemana: number; horaInicio: string; horaFim: string };

export async function criarTurma(
  escolaId: string,
  dados: DadosTurma,
  horarios: Horario[],
  db: Db = prisma,
) {
  const turma = await db.turma.create({ data: { escolaId, ...dados } });
  await db.horarioTurma.createMany({
    data: horarios.map((h) => ({ escolaId, turmaId: turma.id, ...h })),
  });
  return turma;
}

export async function atualizarTurma(
  escolaId: string,
  turmaId: string,
  dados: DadosTurma,
  horarios: Horario[],
  db: Db = prisma,
) {
  await db.turma.updateMany({ where: { id: turmaId, escolaId }, data: dados });
  // Horários são a configuração da grade (nada aponta para eles): trocamos a lista inteira
  await db.horarioTurma.deleteMany({ where: { escolaId, turmaId } });
  await db.horarioTurma.createMany({
    data: horarios.map((h) => ({ escolaId, turmaId, ...h })),
  });
}

export async function atualizarAtivaTurma(escolaId: string, turmaId: string, ativa: boolean) {
  const resultado = await prisma.turma.updateMany({
    where: { id: turmaId, escolaId },
    data: { ativa },
  });
  return resultado.count;
}
