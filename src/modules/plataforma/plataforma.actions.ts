'use server';

import { revalidatePath } from 'next/cache';
import { exigirAdmin } from '@/lib/auth/sessao';
import { erro as falha, sucesso, type EstadoAcao } from '@/lib/acoes';
import { alterarLimiteSchema, alterarStatusSchema } from './plataforma.schemas';
import { alterarLimiteIndependentes, alterarStatus, ErroPlataforma } from './plataforma.service';

// Toda ação confere se quem chamou é admin: uma Server Action pode ser chamada direto.

export async function alterarStatusEscola(
  _estado: EstadoAcao,
  dados: FormData,
): Promise<EstadoAcao> {
  await exigirAdmin();

  const validacao = alterarStatusSchema.safeParse({
    escolaId: dados.get('escolaId'),
    status: dados.get('status'),
  });
  if (!validacao.success) return falha('Dados inválidos.');

  try {
    await alterarStatus(validacao.data.escolaId, validacao.data.status);
  } catch (erro) {
    if (erro instanceof ErroPlataforma) return falha(erro.message);
    throw erro;
  }

  revalidatePath('/admin');
  const texto = validacao.data.status === 'BLOQUEADA' ? 'Escola bloqueada.' : 'Escola ativada.';
  return sucesso(texto);
}

export async function alterarLimiteEscola(
  _estado: EstadoAcao,
  dados: FormData,
): Promise<EstadoAcao> {
  await exigirAdmin();

  const validacao = alterarLimiteSchema.safeParse({
    escolaId: dados.get('escolaId'),
    limite: dados.get('limite'),
  });
  if (!validacao.success) {
    return falha(validacao.error.issues[0]?.message ?? 'Dados inválidos.');
  }

  try {
    await alterarLimiteIndependentes(validacao.data.escolaId, validacao.data.limite);
  } catch (erro) {
    if (erro instanceof ErroPlataforma) return falha(erro.message);
    throw erro;
  }

  revalidatePath('/admin');
  return sucesso('Limite atualizado.');
}
