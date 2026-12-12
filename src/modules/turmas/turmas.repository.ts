import { prisma } from '@/lib/prisma';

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
