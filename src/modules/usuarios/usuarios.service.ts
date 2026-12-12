import type { Papel } from '@/generated/prisma/client';
import * as usuariosRepository from './usuarios.repository';

export type Area = 'painel' | 'professor' | 'portal' | 'admin';

/** Uma área que a pessoa pode abrir, numa escola (o admin não tem escola). */
export type AcessoArea = {
  area: Area;
  escolaId: string | null;
  escolaNome: string | null;
};

export const CAMINHO_DA_AREA: Record<Area, string> = {
  painel: '/painel',
  professor: '/professor',
  portal: '/portal',
  admin: '/admin',
};

const AREA_DO_PAPEL: Record<Papel, Exclude<Area, 'admin'>> = {
  DONO: 'painel',
  GESTOR: 'painel',
  PROFESSOR: 'professor',
  ALUNO: 'portal',
  RESPONSAVEL: 'portal',
};

export const MENSAGEM_ACESSO_INATIVO = 'Seu acesso está inativo. Entre em contato com a escola.';

/**
 * Descobre quais áreas a pessoa pode abrir. Regras do login:
 * - precisa de vínculo ativo;
 * - a escola não pode estar bloqueada;
 * - aluno/responsável precisa de pelo menos uma matrícula ativa (própria ou de um filho).
 * Quando não sobra nenhuma área, devolve o motivo do bloqueio.
 */
export async function listarAcessos(usuario: {
  id: string;
  ehAdminPlataforma: boolean;
}): Promise<{ acessos: AcessoArea[]; motivoBloqueio: string | null }> {
  const acessos: AcessoArea[] = [];
  if (usuario.ehAdminPlataforma) {
    acessos.push({ area: 'admin', escolaId: null, escolaNome: null });
  }

  const vinculos = await usuariosRepository.listarVinculosAtivos(usuario.id);
  let algumaEscolaBloqueada = false;
  let portalSemMatricula = false;

  for (const vinculo of vinculos) {
    if (vinculo.escola.status === 'BLOQUEADA') {
      algumaEscolaBloqueada = true;
      continue;
    }

    const area = AREA_DO_PAPEL[vinculo.papel];
    if (area === 'portal') {
      const matriculas = await usuariosRepository.contarMatriculasAtivasLigadas(
        vinculo.escolaId,
        usuario.id,
      );
      if (matriculas === 0) {
        portalSemMatricula = true;
        continue;
      }
    }

    const jaTem = acessos.some((a) => a.area === area && a.escolaId === vinculo.escolaId);
    if (!jaTem) {
      acessos.push({ area, escolaId: vinculo.escolaId, escolaNome: vinculo.escola.nome });
    }
  }

  let motivoBloqueio: string | null = null;
  if (acessos.length === 0) {
    if (portalSemMatricula) motivoBloqueio = MENSAGEM_ACESSO_INATIVO;
    else if (algumaEscolaBloqueada)
      motivoBloqueio = 'O acesso da sua escola está bloqueado. Fale com o suporte do Compasso.';
    else motivoBloqueio = 'Você não tem acesso ativo a nenhuma escola. Fale com a escola.';
  }

  return { acessos, motivoBloqueio };
}

export function encontrarAcesso(acessos: AcessoArea[], area: Area, escolaId: string | null) {
  return acessos.find((a) => a.area === area && a.escolaId === escolaId) ?? null;
}

/** Grava na sessão a escola escolhida. Só o servidor chama isto. */
export async function definirEscolaAtual(tokenSessao: string, escolaId: string | null) {
  await usuariosRepository.definirEscolaAtualDaSessao(tokenSessao, escolaId);
}

export async function encerrarSessao(tokenSessao: string) {
  await usuariosRepository.apagarSessao(tokenSessao);
}

export async function emailJaCadastrado(email: string) {
  const usuario = await usuariosRepository.buscarUsuarioPorEmail(email.toLowerCase());
  return usuario !== null;
}

export async function marcarSenhaTrocada(usuarioId: string) {
  await usuariosRepository.marcarSenhaTrocada(usuarioId);
}

export async function buscarUsuarioPorEmail(email: string) {
  return usuariosRepository.buscarUsuarioPorEmail(email.toLowerCase());
}
