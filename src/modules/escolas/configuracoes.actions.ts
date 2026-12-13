'use server';

import { revalidatePath } from 'next/cache';
import { erro, sucesso, type EstadoAcao } from '@/lib/acoes';
import { exigirPapel } from '@/lib/auth/sessao';
import { dadosEscolaSchema, lerRegras } from './escolas.schemas';
import { atualizarDadosEscola, atualizarRegrasDaEscola } from './escolas.service';

// Só dono e gestor mudam as configurações. A escola vem sempre da sessão.

export async function salvarDadosEscola(_estado: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);

  const validacao = dadosEscolaSchema.safeParse({
    nome: dados.get('nome'),
    telefone: dados.get('telefone') ?? '',
    email: dados.get('email') ?? '',
    cidade: dados.get('cidade') ?? '',
    uf: dados.get('uf') ?? '',
  });
  if (!validacao.success) return erro(validacao.error.issues[0]?.message ?? 'Confira os dados.');

  await atualizarDadosEscola(escola.id, validacao.data);
  revalidatePath('/painel', 'layout');
  return sucesso('Dados da escola salvos.');
}

export async function salvarRegras(_estado: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);

  const validacao = lerRegras(dados);
  if (!validacao.success) return erro(validacao.error.issues[0]?.message ?? 'Confira os dados.');

  await atualizarRegrasDaEscola(escola.id, validacao.data);
  revalidatePath('/painel/configuracoes');
  return sucesso('Regras salvas.');
}
