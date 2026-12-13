'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { erro, sucesso, type EstadoAcao } from '@/lib/acoes';
import { exigirPapel } from '@/lib/auth/sessao';
import { formatarMoeda } from '@/lib/format';
import { baixaSchema, despesaSchema, mesSchema } from './financeiro.schemas';
import * as financeiroService from './financeiro.service';

// Só dono e gestor. A escola vem da sessão; os ids enviados são conferidos contra ela.

function texto(dados: FormData, campo: string) {
  return String(dados.get(campo) ?? '');
}

async function tentar<T>(acao: () => Promise<T>): Promise<{ valor: T } | { problema: string }> {
  try {
    return { valor: await acao() };
  } catch (e) {
    if (e instanceof financeiroService.ErroFinanceiro) return { problema: e.message };
    throw e;
  }
}

export async function gerarMensalidadesDoMes(
  _estado: EstadoAcao,
  dados: FormData,
): Promise<EstadoAcao> {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const mes = mesSchema.safeParse(dados.get('mes'));
  if (!mes.success) return erro('Mês inválido.');

  const geradas = await financeiroService.gerarMensalidades(escola.id, mes.data);
  await financeiroService.atualizarAtrasadas(escola.id);
  revalidatePath('/painel', 'layout');
  return sucesso(
    geradas === 0
      ? 'Nenhuma mensalidade nova: as deste mês já estavam geradas.'
      : `${geradas} mensalidade(s) gerada(s).`,
  );
}

export type EstadoBaixa = EstadoAcao;

export async function darBaixa(_estado: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const validacao = baixaSchema.safeParse({
    cobrancaId: dados.get('cobrancaId'),
    metodo: dados.get('metodo'),
  });
  if (!validacao.success) return erro(validacao.error.issues[0]?.message ?? 'Confira os dados.');

  const resultado = await tentar(() =>
    financeiroService.darBaixaManual(escola.id, validacao.data.cobrancaId, validacao.data.metodo),
  );
  if ('problema' in resultado) return erro(resultado.problema);
  revalidatePath('/painel', 'layout');
  return sucesso(`Pagamento de ${formatarMoeda(resultado.valor)} registrado.`);
}

export type EstadoLink = EstadoAcao & { link: string | null };

export async function gerarLinkDePagamento(
  _estado: EstadoLink,
  dados: FormData,
): Promise<EstadoLink> {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const id = z.uuid().safeParse(dados.get('cobrancaId'));
  if (!id.success) return { ...erro('Cobrança inválida.'), link: null };

  const resultado = await tentar(() => financeiroService.obterLinkDePagamento(escola.id, id.data));
  if ('problema' in resultado) return { ...erro(resultado.problema), link: null };
  revalidatePath('/painel/financeiro');
  return { ...sucesso('Link de pagamento pronto.'), link: resultado.valor };
}

export async function lancarDespesa(_estado: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const validacao = despesaSchema.safeParse({
    descricao: texto(dados, 'descricao'),
    categoria: texto(dados, 'categoria'),
    valorCentavos: texto(dados, 'valor'),
    data: texto(dados, 'data'),
  });
  if (!validacao.success) return erro(validacao.error.issues[0]?.message ?? 'Confira os dados.');

  await financeiroService.lancarDespesaDaEscola(escola.id, validacao.data);
  revalidatePath('/painel/financeiro');
  return sucesso('Despesa lançada.');
}
