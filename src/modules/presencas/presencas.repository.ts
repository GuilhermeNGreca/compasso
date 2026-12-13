import { prisma } from '@/lib/prisma';
import type { Db } from '@/lib/transacao';

// Repository: só lê e grava no banco. Toda consulta filtra por escolaId.

export function listarPresencasDoDia(escolaId: string, turmaId: string, data: Date) {
  return prisma.presenca.findMany({ where: { escolaId, turmaId, data } });
}

/** Grava (ou corrige) a presença de um aluno num dia: uma por aluno, turma e data. */
export function salvarPresenca(
  dados: {
    escolaId: string;
    turmaId: string;
    alunoId: string;
    data: Date;
    situacao: 'PRESENTE' | 'FALTA' | 'REPOSICAO';
    registradoPorId: string;
  },
  db: Db = prisma,
) {
  const { escolaId, turmaId, alunoId, data, situacao, registradoPorId } = dados;
  return db.presenca.upsert({
    where: { turmaId_alunoId_data: { turmaId, alunoId, data } },
    update: { situacao, registradoPorId },
    create: { escolaId, turmaId, alunoId, data, situacao, registradoPorId },
  });
}

/** Turmas que já têm chamada registrada no dia. */
export function listarTurmasComChamada(escolaId: string, data: Date) {
  return prisma.presenca.findMany({
    where: { escolaId, data },
    distinct: ['turmaId'],
    select: { turmaId: true },
  });
}
