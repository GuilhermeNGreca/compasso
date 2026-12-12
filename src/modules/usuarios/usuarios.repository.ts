import { prisma } from '@/lib/prisma';

// Repository: só lê e grava no banco.
// Exceção à regra do escolaId: no login ainda não há escola escolhida,
// então buscamos os vínculos da pessoa em todas as escolas.

export function listarVinculosAtivos(usuarioId: string) {
  return prisma.vinculo.findMany({
    where: { usuarioId, ativo: true },
    include: { escola: { select: { id: true, nome: true, status: true } } },
    orderBy: { criadoEm: 'asc' },
  });
}

/** Conta matrículas ativas da própria pessoa (aluno) ou de um filho (responsável). */
export function contarMatriculasAtivasLigadas(escolaId: string, usuarioId: string) {
  return prisma.matricula.count({
    where: {
      escolaId,
      status: 'ATIVA',
      aluno: { OR: [{ usuarioId }, { responsavel: { usuarioId } }] },
    },
  });
}

export function buscarUsuarioPorEmail(email: string) {
  return prisma.usuario.findUnique({ where: { email } });
}

export async function definirEscolaAtualDaSessao(tokenSessao: string, escolaId: string | null) {
  await prisma.sessao.update({ where: { token: tokenSessao }, data: { escolaAtualId: escolaId } });
}

export async function apagarSessao(tokenSessao: string) {
  await prisma.sessao.deleteMany({ where: { token: tokenSessao } });
}

export async function marcarSenhaTrocada(usuarioId: string) {
  await prisma.usuario.update({ where: { id: usuarioId }, data: { precisaTrocarSenha: false } });
}
