import type {
  Periodicidade,
  StatusMatricula,
  TipoHistoricoMatricula,
} from '@/generated/prisma/client';
import { prisma } from '@/lib/prisma';
import type { Db } from '@/lib/transacao';

// Repository: só lê e grava no banco. Toda consulta filtra por escolaId.

// ---------- Planos ----------

export function listarPlanos(escolaId: string) {
  return prisma.plano.findMany({
    where: { escolaId },
    orderBy: [{ ativo: 'desc' }, { nome: 'asc' }],
    include: {
      professorDono: { select: { nome: true } },
      _count: { select: { matriculas: { where: { status: 'ATIVA' } } } },
    },
  });
}

export function buscarPlano(escolaId: string, planoId: string) {
  return prisma.plano.findFirst({ where: { id: planoId, escolaId } });
}

type DadosPlano = {
  nome: string;
  valorCentavos: number;
  periodicidade: Periodicidade;
  professorDonoId: string | null;
};

export async function criarPlano(escolaId: string, dados: DadosPlano) {
  await prisma.plano.create({ data: { escolaId, ...dados } });
}

export async function atualizarPlano(
  escolaId: string,
  planoId: string,
  dados: DadosPlano & { ativo: boolean },
) {
  const resultado = await prisma.plano.updateMany({
    where: { id: planoId, escolaId },
    data: dados,
  });
  return resultado.count;
}

// ---------- Matrículas ----------

export function listarMatriculas(escolaId: string, status: StatusMatricula) {
  return prisma.matricula.findMany({
    where: { escolaId, status },
    orderBy: [{ aluno: { nome: 'asc' } }],
    include: {
      aluno: { select: { nome: true } },
      turma: { select: { nome: true } },
      plano: { select: { nome: true } },
    },
  });
}

export function contarMatriculasPorStatus(escolaId: string) {
  return prisma.matricula.groupBy({ by: ['status'], where: { escolaId }, _count: true });
}

export function buscarMatricula(escolaId: string, matriculaId: string) {
  return prisma.matricula.findFirst({
    where: { id: matriculaId, escolaId },
    include: {
      aluno: { select: { id: true, nome: true, status: true } },
      turma: { select: { id: true, nome: true, ativa: true, professorDonoId: true } },
      plano: { select: { id: true, nome: true } },
      reativadaEm: { select: { id: true } },
      matriculaAnterior: { select: { id: true } },
      historico: {
        orderBy: { criadoEm: 'desc' },
        include: { feitoPor: { select: { nome: true } } },
      },
    },
  });
}

/** Matrícula ainda "aberta" (ativa ou trancada) do aluno na turma. */
export function buscarMatriculaAbertaNaTurma(escolaId: string, alunoId: string, turmaId: string) {
  return prisma.matricula.findFirst({
    where: { escolaId, alunoId, turmaId, status: { in: ['ATIVA', 'TRANCADA'] } },
  });
}

export function criarMatricula(
  dados: {
    escolaId: string;
    alunoId: string;
    turmaId: string;
    planoId: string;
    valorCentavos: number;
    descontoCentavos: number;
    diaVencimento: number;
    dataInicio: Date;
    matriculaAnteriorId: string | null;
  },
  db: Db = prisma,
) {
  return db.matricula.create({ data: dados });
}

export async function atualizarMatricula(
  escolaId: string,
  matriculaId: string,
  dados: {
    status?: StatusMatricula;
    turmaId?: string;
    dataFim?: Date | null;
    motivoSaida?: string | null;
  },
  db: Db = prisma,
) {
  await db.matricula.updateMany({ where: { id: matriculaId, escolaId }, data: dados });
}

export async function registrarHistorico(
  dados: {
    escolaId: string;
    matriculaId: string;
    tipo: TipoHistoricoMatricula;
    detalhes: string | null;
    feitoPorId: string;
  },
  db: Db = prisma,
) {
  await db.matriculaHistorico.create({ data: dados });
}

/** Alunos com matrícula ativa na turma. */
export function listarMatriculasAtivasDaTurma(escolaId: string, turmaId: string) {
  return prisma.matricula.findMany({
    where: { escolaId, turmaId, status: 'ATIVA' },
    orderBy: { aluno: { nome: 'asc' } },
    include: {
      aluno: {
        select: { id: true, nome: true, dataNascimento: true, observacoesSaude: true },
      },
    },
  });
}

export function listarTurmasComMatriculaAtiva(escolaId: string, alunoId: string) {
  return prisma.matricula.findMany({
    where: { escolaId, alunoId, status: 'ATIVA' },
    select: { turmaId: true },
  });
}
