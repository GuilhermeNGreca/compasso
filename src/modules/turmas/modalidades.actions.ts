'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { erro, sucesso, type EstadoAcao } from '@/lib/acoes';
import { exigirPapel } from '@/lib/auth/sessao';
import { modalidadeSchema, nivelSchema } from './turmas.schemas';
import * as turmasService from './turmas.service';

// Só dono e gestor. A escola vem da sessão; os ids enviados são conferidos contra ela.

const idSchema = z.uuid();

async function executar(acao: () => Promise<void>, mensagem: string): Promise<EstadoAcao> {
  try {
    await acao();
  } catch (e) {
    if (e instanceof turmasService.ErroTurmas) return erro(e.message);
    throw e;
  }
  revalidatePath('/painel/configuracoes');
  return sucesso(mensagem);
}

export async function salvarModalidade(_estado: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const validacao = modalidadeSchema.safeParse({
    nome: dados.get('nome'),
    descricao: dados.get('descricao') ?? '',
  });
  if (!validacao.success) return erro(validacao.error.issues[0]?.message ?? 'Confira os dados.');

  const modalidadeId = dados.get('modalidadeId');
  if (modalidadeId) {
    const id = idSchema.safeParse(modalidadeId);
    if (!id.success) return erro('Modalidade inválida.');
    return executar(
      () => turmasService.atualizarModalidade(escola.id, id.data, validacao.data),
      'Modalidade salva.',
    );
  }
  return executar(
    () => turmasService.criarModalidade(escola.id, validacao.data),
    'Modalidade criada.',
  );
}

export async function salvarNivel(_estado: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const validacao = nivelSchema.safeParse({
    nome: dados.get('nome'),
    ordem: dados.get('ordem') || 0,
  });
  if (!validacao.success) return erro(validacao.error.issues[0]?.message ?? 'Confira os dados.');

  const nivelId = dados.get('nivelId');
  if (nivelId) {
    const id = idSchema.safeParse(nivelId);
    if (!id.success) return erro('Nível inválido.');
    return executar(
      () => turmasService.atualizarNivel(escola.id, id.data, validacao.data),
      'Nível salvo.',
    );
  }

  const modalidadeId = idSchema.safeParse(dados.get('modalidadeId'));
  if (!modalidadeId.success) return erro('Modalidade inválida.');
  return executar(
    () => turmasService.criarNivel(escola.id, modalidadeId.data, validacao.data),
    'Nível criado.',
  );
}
