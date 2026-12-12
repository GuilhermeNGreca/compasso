'use server';

import { APIError } from 'better-auth/api';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth/auth';
import { destinoAposLogin, entrarComSenha } from '@/lib/auth/login';
import { loginSchema, trocarSenhaSchema } from './usuarios.schemas';
import * as usuariosService from './usuarios.service';

export type EstadoFormulario = { erro: string | null };

export async function entrar(
  _estado: EstadoFormulario,
  dados: FormData,
): Promise<EstadoFormulario> {
  const validacao = loginSchema.safeParse({ email: dados.get('email'), senha: dados.get('senha') });
  if (!validacao.success) {
    return { erro: validacao.error.issues[0]?.message ?? 'Confira os dados.' };
  }

  const resultado = await entrarComSenha(validacao.data.email, validacao.data.senha);
  if ('erro' in resultado) return { erro: resultado.erro };
  redirect(resultado.caminho);
}

/** Escolhe a área (e a escola) depois do login ou pelo botão "Trocar área". */
export async function escolherArea(dados: FormData) {
  const sessao = await auth.api.getSession({ headers: await headers() });
  if (!sessao) redirect('/entrar');

  const area = String(dados.get('area'));
  const escolaId = dados.get('escolaId') ? String(dados.get('escolaId')) : null;

  // A escolha só vale se a pessoa realmente tem essa área nessa escola
  const { acessos } = await usuariosService.listarAcessos(sessao.user);
  const acesso = acessos.find((a) => a.area === area && a.escolaId === escolaId);
  if (!acesso) redirect('/escolher-area');

  await usuariosService.definirEscolaAtual(sessao.session.token, acesso.escolaId);
  redirect(usuariosService.CAMINHO_DA_AREA[acesso.area]);
}

export async function sair() {
  await auth.api.signOut({ headers: await headers() });
  redirect('/');
}

export async function trocarSenha(
  _estado: EstadoFormulario,
  dados: FormData,
): Promise<EstadoFormulario> {
  const sessao = await auth.api.getSession({ headers: await headers() });
  if (!sessao) redirect('/entrar');

  const validacao = trocarSenhaSchema.safeParse({
    senhaAtual: dados.get('senhaAtual'),
    novaSenha: dados.get('novaSenha'),
    confirmacao: dados.get('confirmacao'),
  });
  if (!validacao.success) {
    return { erro: validacao.error.issues[0]?.message ?? 'Confira os dados.' };
  }

  try {
    await auth.api.changePassword({
      body: {
        currentPassword: validacao.data.senhaAtual,
        newPassword: validacao.data.novaSenha,
      },
      headers: await headers(),
    });
  } catch (erro) {
    if (erro instanceof APIError) return { erro: 'A senha atual está incorreta.' };
    throw erro;
  }

  await usuariosService.marcarSenhaTrocada(sessao.user.id);

  const destino = await destinoAposLogin(sessao.session.token, {
    ...sessao.user,
    precisaTrocarSenha: false,
  });
  if ('erro' in destino) return { erro: destino.erro };
  redirect(destino.caminho);
}
