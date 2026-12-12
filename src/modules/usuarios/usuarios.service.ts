import type { Papel } from '@/generated/prisma/client';
import { hashPassword } from 'better-auth/crypto';
import type { Db } from '@/lib/transacao';
import { gerarSenhaProvisoria } from './senha-provisoria';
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

/** Cria a pessoa com a senha escolhida por ela (ex.: dono no cadastro da escola). */
export async function criarLoginComSenha(
  dados: { nome: string; email: string; senha: string },
  db?: Db,
) {
  return usuariosRepository.criarUsuarioComConta(
    {
      nome: dados.nome,
      email: dados.email.toLowerCase(),
      senhaCriptografada: await hashPassword(dados.senha),
      precisaTrocarSenha: false,
    },
    db,
  );
}

/**
 * Login para quem a escola cadastra (professor, aluno, responsável).
 * Se o e-mail já tem conta, reaproveita (a pessoa entra com a senha dela).
 * Senão, cria com senha provisória e devolve essa senha para a escola repassar.
 */
export async function criarOuReaproveitarLogin(
  dados: { nome: string; email: string },
  db?: Db,
): Promise<{ usuarioId: string; senhaProvisoria: string | null }> {
  const email = dados.email.toLowerCase();
  const existente = await usuariosRepository.buscarUsuarioPorEmail(email);
  if (existente) return { usuarioId: existente.id, senhaProvisoria: null };

  const senhaProvisoria = gerarSenhaProvisoria();
  const usuario = await usuariosRepository.criarUsuarioComConta(
    {
      nome: dados.nome,
      email,
      senhaCriptografada: await hashPassword(senhaProvisoria),
      precisaTrocarSenha: true,
    },
    db,
  );
  return { usuarioId: usuario.id, senhaProvisoria };
}

export function vincular(escolaId: string, usuarioId: string, papel: Papel, db?: Db) {
  return usuariosRepository.garantirVinculo(escolaId, usuarioId, papel, db);
}
