'use server';

import { revalidatePath } from 'next/cache';
import { exigirAdmin } from '@/lib/auth/sessao';
import type { EstadoFormulario } from '@/modules/usuarios/usuarios.actions';
import { alterarLimiteSchema, alterarStatusSchema } from './plataforma.schemas';
import { alterarLimiteIndependentes, alterarStatus, ErroPlataforma } from './plataforma.service';

export type EstadoAcaoAdmin = EstadoFormulario & { sucesso: string | null };

// Toda ação confere se quem chamou é admin: uma Server Action pode ser chamada direto.

export async function alterarStatusEscola(
  _estado: EstadoAcaoAdmin,
  dados: FormData,
): Promise<EstadoAcaoAdmin> {
  await exigirAdmin();

  const validacao = alterarStatusSchema.safeParse({
    escolaId: dados.get('escolaId'),
    status: dados.get('status'),
  });
  if (!validacao.success) return { erro: 'Dados inválidos.', sucesso: null };

  try {
    await alterarStatus(validacao.data.escolaId, validacao.data.status);
  } catch (erro) {
    if (erro instanceof ErroPlataforma) return { erro: erro.message, sucesso: null };
    throw erro;
  }

  revalidatePath('/admin');
  const texto = validacao.data.status === 'BLOQUEADA' ? 'Escola bloqueada.' : 'Escola ativada.';
  return { erro: null, sucesso: texto };
}

export async function alterarLimiteEscola(
  _estado: EstadoAcaoAdmin,
  dados: FormData,
): Promise<EstadoAcaoAdmin> {
  await exigirAdmin();

  const validacao = alterarLimiteSchema.safeParse({
    escolaId: dados.get('escolaId'),
    limite: dados.get('limite'),
  });
  if (!validacao.success) {
    return { erro: validacao.error.issues[0]?.message ?? 'Dados inválidos.', sucesso: null };
  }

  try {
    await alterarLimiteIndependentes(validacao.data.escolaId, validacao.data.limite);
  } catch (erro) {
    if (erro instanceof ErroPlataforma) return { erro: erro.message, sucesso: null };
    throw erro;
  }

  revalidatePath('/admin');
  return { erro: null, sucesso: 'Limite atualizado.' };
}
