import type { TipoProfessor } from '@/generated/prisma/client';
import { prisma } from '@/lib/prisma';
import type { Db } from '@/lib/transacao';

// Repository: só lê e grava no banco. Toda consulta filtra por escolaId.

export function buscarProfessorDoUsuario(escolaId: string, usuarioId: string) {
  return prisma.professor.findFirst({ where: { escolaId, usuarioId, ativo: true } });
}

export function buscarProfessor(escolaId: string, professorId: string) {
  return prisma.professor.findFirst({ where: { id: professorId, escolaId } });
}

export function listarProfessores(escolaId: string) {
  return prisma.professor.findMany({
    where: { escolaId },
    orderBy: { nome: 'asc' },
    include: { usuario: { select: { email: true } } },
  });
}

export function contarIndependentesAtivos(escolaId: string) {
  return prisma.professor.count({ where: { escolaId, tipo: 'INDEPENDENTE', ativo: true } });
}

export function criarProfessor(
  dados: {
    escolaId: string;
    usuarioId: string;
    nome: string;
    telefone: string | null;
    tipo: TipoProfessor;
    percentualProfessor: number;
  },
  db: Db = prisma,
) {
  return db.professor.create({ data: dados });
}

export async function atualizarTipoEPercentual(
  escolaId: string,
  professorId: string,
  dados: { tipo: TipoProfessor; percentualProfessor: number; carteiraAsaas: string | null },
  db: Db = prisma,
) {
  await db.professor.updateMany({ where: { id: professorId, escolaId }, data: dados });
}
