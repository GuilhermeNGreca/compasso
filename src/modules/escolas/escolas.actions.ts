'use server';

import { redirect } from 'next/navigation';
import { entrarComSenha } from '@/lib/auth/login';
import type { EstadoFormulario } from '@/modules/usuarios/usuarios.actions';
import { cadastroEscolaSchema } from './escolas.schemas';
import { cadastrarEscola, ErroCadastro } from './escolas.service';

export async function cadastrar(
  _estado: EstadoFormulario,
  dados: FormData,
): Promise<EstadoFormulario> {
  const validacao = cadastroEscolaSchema.safeParse({
    nomeEscola: dados.get('nomeEscola'),
    nomeDono: dados.get('nomeDono'),
    email: dados.get('email'),
    senha: dados.get('senha'),
  });
  if (!validacao.success) {
    return { erro: validacao.error.issues[0]?.message ?? 'Confira os dados.' };
  }

  try {
    await cadastrarEscola(validacao.data);
  } catch (erro) {
    if (erro instanceof ErroCadastro) return { erro: erro.message };
    throw erro;
  }

  // Escola criada: já entra e vai para o painel
  const resultado = await entrarComSenha(validacao.data.email, validacao.data.senha);
  if ('erro' in resultado) return { erro: resultado.erro };
  redirect(resultado.caminho);
}
