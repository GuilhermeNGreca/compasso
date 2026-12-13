import { prisma } from '@/lib/prisma';

// Repository: só lê e grava no banco. Toda consulta filtra por escolaId.

const comDetalhes = {
  turma: { select: { nome: true } },
  autor: { select: { nome: true } },
} as const;

/** Avisos no ar para a escola toda e para as turmas indicadas. */
export function listarAvisosParaTurmas(escolaId: string, turmaIds: string[]) {
  return prisma.aviso.findMany({
    where: {
      escolaId,
      arquivadoEm: null,
      OR: [{ turmaId: null }, { turmaId: { in: turmaIds } }],
    },
    orderBy: { criadoEm: 'desc' },
    include: comDetalhes,
  });
}

/** Todos os avisos no ar da escola (para a gestão). */
export function listarAvisosDaEscola(escolaId: string) {
  return prisma.aviso.findMany({
    where: { escolaId, arquivadoEm: null },
    orderBy: { criadoEm: 'desc' },
    include: comDetalhes,
  });
}

export function buscarAviso(escolaId: string, id: string) {
  return prisma.aviso.findFirst({ where: { escolaId, id, arquivadoEm: null } });
}

export function criarAviso(dados: {
  escolaId: string;
  turmaId: string | null;
  autorId: string;
  titulo: string;
  mensagem: string;
}) {
  return prisma.aviso.create({ data: dados });
}

export async function arquivarAviso(escolaId: string, id: string) {
  await prisma.aviso.updateMany({ where: { escolaId, id }, data: { arquivadoEm: new Date() } });
}
