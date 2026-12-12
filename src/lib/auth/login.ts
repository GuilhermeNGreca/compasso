import { APIError } from 'better-auth/api';
import { headers } from 'next/headers';
import { auth } from '@/lib/auth/auth';
import * as usuariosService from '@/modules/usuarios/usuarios.service';

/**
 * Depois de entrar: decide para onde a pessoa vai.
 * Uma área → vai direto. Mais de uma → escolhe. Nenhuma → bloqueia com o motivo.
 */
export async function destinoAposLogin(
  token: string,
  usuario: { id: string; ehAdminPlataforma: boolean; precisaTrocarSenha: boolean },
): Promise<{ caminho: string } | { erro: string }> {
  const { acessos, motivoBloqueio } = await usuariosService.listarAcessos(usuario);

  if (acessos.length === 0) {
    // Sem nenhuma área liberada: encerra a sessão recém-criada
    await usuariosService.encerrarSessao(token);
    return { erro: motivoBloqueio ?? usuariosService.MENSAGEM_ACESSO_INATIVO };
  }

  const [unico] = acessos;
  if (acessos.length === 1 && unico) {
    await usuariosService.definirEscolaAtual(token, unico.escolaId);
    if (usuario.precisaTrocarSenha) return { caminho: '/trocar-senha' };
    return { caminho: usuariosService.CAMINHO_DA_AREA[unico.area] };
  }

  if (usuario.precisaTrocarSenha) return { caminho: '/trocar-senha' };
  return { caminho: '/escolher-area' };
}

/** Entra com e-mail e senha e grava a sessão. Usado também logo após o cadastro da escola. */
export async function entrarComSenha(email: string, senha: string) {
  try {
    const resultado = await auth.api.signInEmail({
      body: { email, password: senha },
      headers: await headers(),
    });
    return destinoAposLogin(resultado.token, resultado.user);
  } catch (erro) {
    if (erro instanceof APIError) return { erro: 'E-mail ou senha incorretos.' };
    throw erro;
  }
}
