import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import type { Papel } from '@/generated/prisma/client';
import { auth } from '@/lib/auth/auth';
import * as escolasService from '@/modules/escolas/escolas.service';
import * as usuariosService from '@/modules/usuarios/usuarios.service';

// Lê a sessão uma vez por requisição (o `cache` evita ir ao banco várias vezes)
const obterSessao = cache(async () => {
  return auth.api.getSession({ headers: await headers() });
});

/** Pessoa logada, ou null. */
export async function obterUsuarioAtual() {
  const sessao = await obterSessao();
  return sessao?.user ?? null;
}

/** Escola escolhida nesta sessão, ou null. O escolaId vem sempre da sessão. */
export async function obterEscolaAtual() {
  const sessao = await obterSessao();
  const escolaId = sessao?.session.escolaAtualId;
  if (!escolaId) return null;
  return escolasService.buscarEscola(escolaId);
}

const AREA_DOS_PAPEIS = (papeis: Papel[]): usuariosService.Area => {
  if (papeis.includes('DONO') || papeis.includes('GESTOR')) return 'painel';
  if (papeis.includes('PROFESSOR')) return 'professor';
  return 'portal';
};

/**
 * Garante que a pessoa está logada e tem um dos papéis na escola atual.
 * Se não tiver, manda para o login, para a troca de senha ou para a escolha de área.
 */
export async function exigirPapel(papeis: Papel[]) {
  const area = AREA_DOS_PAPEIS(papeis);
  const sessao = await obterSessao();
  if (!sessao) redirect(area === 'portal' ? '/portal/entrar' : '/entrar');

  const usuario = sessao.user;
  if (usuario.precisaTrocarSenha) redirect('/trocar-senha');

  const escolaId = sessao.session.escolaAtualId ?? null;
  const { acessos } = await usuariosService.listarAcessos(usuario);
  const acesso = usuariosService.encontrarAcesso(acessos, area, escolaId);
  if (!acesso || !escolaId) redirect('/escolher-area');

  return { usuario, escola: { id: escolaId, nome: acesso.escolaNome ?? '' } };
}

/** Garante que a pessoa é admin da plataforma. */
export async function exigirAdmin() {
  const sessao = await obterSessao();
  if (!sessao) redirect('/entrar');
  if (sessao.user.precisaTrocarSenha) redirect('/trocar-senha');
  if (!sessao.user.ehAdminPlataforma) redirect('/escolher-area');
  return { usuario: sessao.user };
}
