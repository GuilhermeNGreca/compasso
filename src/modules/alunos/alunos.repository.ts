import type { StatusAluno } from '@/generated/prisma/client';
import { prisma } from '@/lib/prisma';
import type { Db } from '@/lib/transacao';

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

/** Alunos (ativos ou inativos) com a matrícula mais recente e as cobranças em aberto. */
export function listarAlunosComCobrancasEmAberto(escolaId: string, status: StatusAluno = 'ATIVO') {
  return prisma.aluno.findMany({
    where: { escolaId, status },
    orderBy: { nome: 'asc' },
    include: {
      matriculas: {
        orderBy: { criadoEm: 'desc' },
        take: 1,
        include: { turma: { select: { nome: true } } },
      },
      cobrancas: {
        where: { status: { in: ['PENDENTE', 'ATRASADA'] } },
        orderBy: { vencimento: 'asc' },
        select: { status: true, vencimento: true },
      },
    },
  });
}

/** Alunos ligados a uma pessoa: ela mesma (aluno) ou seus filhos (responsável). */
export function listarAlunosDoUsuario(escolaId: string, usuarioId: string) {
  return prisma.aluno.findMany({
    where: { escolaId, OR: [{ usuarioId }, { responsavel: { usuarioId } }] },
    orderBy: { nome: 'asc' },
    include: {
      matriculas: { where: { status: 'ATIVA' }, select: { turmaId: true } },
    },
  });
}

/** Tudo o que a página do aluno mostra: responsável, irmãos, login e matrículas. */
export function buscarAlunoDetalhado(escolaId: string, alunoId: string) {
  return prisma.aluno.findFirst({
    where: { id: alunoId, escolaId },
    include: {
      usuario: { select: { email: true } },
      responsavel: {
        include: {
          usuario: { select: { email: true } },
          alunos: { select: { id: true, nome: true, status: true }, orderBy: { nome: 'asc' } },
        },
      },
      matriculas: {
        orderBy: { criadoEm: 'desc' },
        include: { turma: { select: { nome: true } } },
      },
    },
  });
}

export function listarResponsaveisAtivos(escolaId: string) {
  return prisma.responsavel.findMany({
    where: { escolaId, ativo: true },
    orderBy: { nome: 'asc' },
    include: { alunos: { select: { nome: true }, orderBy: { nome: 'asc' } } },
  });
}

export function buscarResponsavel(escolaId: string, responsavelId: string) {
  return prisma.responsavel.findFirst({ where: { id: responsavelId, escolaId, ativo: true } });
}

export function criarResponsavel(
  dados: {
    escolaId: string;
    usuarioId: string | null;
    nome: string;
    cpf: string | null;
    email: string | null;
    telefone: string | null;
  },
  db: Db = prisma,
) {
  return db.responsavel.create({ data: dados });
}

export function criarAluno(
  dados: {
    escolaId: string;
    usuarioId: string | null;
    responsavelId: string | null;
    nome: string;
    dataNascimento: Date | null;
    cpf: string | null;
    email: string | null;
    telefone: string | null;
    observacoesSaude: string | null;
  },
  db: Db = prisma,
) {
  return db.aluno.create({ data: dados });
}

export async function atualizarAluno(
  escolaId: string,
  alunoId: string,
  dados: {
    nome: string;
    dataNascimento: Date | null;
    cpf: string | null;
    telefone: string | null;
    observacoesSaude: string | null;
  },
) {
  const resultado = await prisma.aluno.updateMany({
    where: { id: alunoId, escolaId },
    data: dados,
  });
  return resultado.count;
}

export async function atualizarStatusAluno(escolaId: string, alunoId: string, status: StatusAluno) {
  const resultado = await prisma.aluno.updateMany({
    where: { id: alunoId, escolaId },
    data: { status },
  });
  return resultado.count;
}

export function contarMatriculasAtivas(escolaId: string, alunoId: string) {
  return prisma.matricula.count({ where: { escolaId, alunoId, status: 'ATIVA' } });
}
