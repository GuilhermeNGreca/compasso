'use server';

import { revalidatePath } from 'next/cache';
import { erro, sucesso, type EstadoAcao } from '@/lib/acoes';
import { exigirPapel } from '@/lib/auth/sessao';
import { novoProfessorSchema, tipoProfessorSchema } from './professores.schemas';
import { alterarTipoEPercentual, cadastrarProfessor, ErroProfessor } from './professores.service';

// Só dono e gestor. A escola vem da sessão.

export type EstadoNovoProfessor = EstadoAcao & {
  /** Mostrada uma única vez, para a escola repassar ao professor */
  senhaProvisoria: string | null;
  email: string | null;
};

export async function novoProfessor(
  _estado: EstadoNovoProfessor,
  dados: FormData,
): Promise<EstadoNovoProfessor> {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const vazio = { senhaProvisoria: null, email: null };

  const validacao = novoProfessorSchema.safeParse({
    nome: dados.get('nome'),
    email: dados.get('email'),
    telefone: dados.get('telefone') ?? '',
    tipo: dados.get('tipo'),
    percentualProfessor: dados.get('percentualProfessor') || 0,
  });
  if (!validacao.success) {
    return { ...erro(validacao.error.issues[0]?.message ?? 'Confira os dados.'), ...vazio };
  }

  try {
    const { senhaProvisoria } = await cadastrarProfessor(escola.id, validacao.data);
    revalidatePath('/painel/configuracoes');
    const mensagem = senhaProvisoria
      ? 'Professor cadastrado. Anote a senha provisória.'
      : 'Professor cadastrado. Esta pessoa já tinha conta e entra com a senha dela.';
    return { ...sucesso(mensagem), senhaProvisoria, email: validacao.data.email };
  } catch (e) {
    if (e instanceof ErroProfessor) return { ...erro(e.message), ...vazio };
    throw e;
  }
}

export async function salvarTipoProfessor(
  _estado: EstadoAcao,
  dados: FormData,
): Promise<EstadoAcao> {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);

  const validacao = tipoProfessorSchema.safeParse({
    professorId: dados.get('professorId'),
    tipo: dados.get('tipo'),
    percentualProfessor: dados.get('percentualProfessor') || 0,
    carteiraAsaas: String(dados.get('carteiraAsaas') ?? '').trim(),
  });
  if (!validacao.success) return erro(validacao.error.issues[0]?.message ?? 'Confira os dados.');

  try {
    const { professorId, tipo, percentualProfessor, carteiraAsaas } = validacao.data;
    await alterarTipoEPercentual(escola.id, professorId, tipo, percentualProfessor, carteiraAsaas);
  } catch (e) {
    if (e instanceof ErroProfessor) return erro(e.message);
    throw e;
  }
  revalidatePath('/painel/configuracoes');
  return sucesso('Professor atualizado.');
}
