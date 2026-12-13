import { prisma } from '@/lib/prisma';
import type { Db } from '@/lib/transacao';

// Repository: só lê e grava no banco. Toda consulta filtra por escolaId.

const comDono = {
  professorDono: { select: { nome: true } },
  _count: { select: { participantes: { where: { removidoEm: null } } } },
} as const;

/** `professorDonoId` undefined: todos os eventos; preenchido: só os daquele independente. */
export function listarEventos(escolaId: string, professorDonoId?: string) {
  return prisma.evento.findMany({
    where: { escolaId, ...(professorDonoId ? { professorDonoId } : {}) },
    orderBy: { data: 'asc' },
    include: comDono,
  });
}

export function buscarEvento(escolaId: string, id: string) {
  return prisma.evento.findFirst({ where: { escolaId, id }, include: comDono });
}

type DadosEvento = {
  nome: string;
  data: Date;
  local: string | null;
  descricao: string | null;
  valorCentavos: number;
  vencimento: Date | null;
};

export function criarEvento(escolaId: string, professorDonoId: string | null, dados: DadosEvento) {
  return prisma.evento.create({ data: { escolaId, professorDonoId, ...dados } });
}

export async function atualizarEvento(escolaId: string, id: string, dados: DadosEvento) {
  await prisma.evento.updateMany({ where: { escolaId, id }, data: dados });
}

export async function cancelarEvento(escolaId: string, id: string, db: Db = prisma) {
  await db.evento.updateMany({ where: { escolaId, id }, data: { canceladoEm: new Date() } });
}

export function listarParticipantes(escolaId: string, eventoId: string) {
  return prisma.eventoParticipante.findMany({
    where: { escolaId, eventoId, removidoEm: null },
    orderBy: { aluno: { nome: 'asc' } },
    include: { aluno: { select: { id: true, nome: true } } },
  });
}

/** Coloca o aluno no evento (ou o traz de volta, se tinha sido tirado). */
export async function adicionarParticipante(
  escolaId: string,
  eventoId: string,
  alunoId: string,
  db: Db = prisma,
) {
  await db.eventoParticipante.upsert({
    where: { eventoId_alunoId: { eventoId, alunoId } },
    update: { removidoEm: null },
    create: { escolaId, eventoId, alunoId },
  });
}

export async function removerParticipante(
  escolaId: string,
  eventoId: string,
  alunoId: string,
  db: Db = prisma,
) {
  await db.eventoParticipante.updateMany({
    where: { escolaId, eventoId, alunoId },
    data: { removidoEm: new Date() },
  });
}
