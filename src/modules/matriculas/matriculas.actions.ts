'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { erro, sucesso, type EstadoAcao } from '@/lib/acoes';
import { exigirPapel } from '@/lib/auth/sessao';
import * as financeiroService from '@/modules/financeiro/financeiro.service';
import { matriculaSchema, motivoSchema, planoSchema } from './matriculas.schemas';
import * as matriculasService from './matriculas.service';

// Só dono e gestor. A escola vem da sessão; os ids enviados são conferidos contra ela.

const idSchema = z.uuid();

function texto(dados: FormData, campo: string) {
  return String(dados.get(campo) ?? '');
}

/** Roda a regra; erro de negócio vira mensagem no formulário. */
async function tentar(acao: () => Promise<unknown>): Promise<string | null> {
  try {
    await acao();
    return null;
  } catch (e) {
    if (e instanceof matriculasService.ErroMatricula) return e.message;
    throw e;
  }
}

function revalidarTudo() {
  revalidatePath('/painel', 'layout');
}

// ---------- Planos ----------

export async function salvarPlano(_estado: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const validacao = planoSchema.safeParse({
    nome: texto(dados, 'nome'),
    valorCentavos: texto(dados, 'valor'),
    periodicidade: texto(dados, 'periodicidade'),
    professorDonoId: texto(dados, 'professorDonoId'),
  });
  if (!validacao.success) return erro(validacao.error.issues[0]?.message ?? 'Confira os dados.');

  const planoId = dados.get('planoId');
  const problema = await tentar(async () => {
    if (planoId) {
      const id = idSchema.safeParse(planoId);
      if (!id.success) throw new matriculasService.ErroMatricula('Plano inválido.');
      await matriculasService.atualizarPlano(escola.id, id.data, {
        ...validacao.data,
        ativo: dados.get('ativo') === 'on',
      });
    } else {
      await matriculasService.criarPlano(escola.id, validacao.data);
    }
  });
  if (problema) return erro(problema);
  revalidatePath('/painel/configuracoes');
  return sucesso(planoId ? 'Plano salvo.' : 'Plano criado.');
}

// ---------- Matrículas ----------

function lerMatricula(dados: FormData) {
  return matriculaSchema.safeParse({
    alunoId: texto(dados, 'alunoId'),
    turmaId: texto(dados, 'turmaId'),
    planoId: texto(dados, 'planoId'),
    diaVencimento: texto(dados, 'diaVencimento'),
    descontoCentavos: texto(dados, 'desconto'),
    dataInicio: texto(dados, 'dataInicio'),
  });
}

/** Nova matrícula, ou reativação quando vem o id da matrícula anterior. */
export async function salvarMatricula(_estado: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { escola, usuario } = await exigirPapel(['DONO', 'GESTOR']);
  const validacao = lerMatricula(dados);
  if (!validacao.success) return erro(validacao.error.issues[0]?.message ?? 'Confira os dados.');

  const anterior = texto(dados, 'matriculaAnteriorId');
  let novaId = '';
  const problema = await tentar(async () => {
    if (anterior) {
      const id = idSchema.safeParse(anterior);
      if (!id.success) throw new matriculasService.ErroMatricula('Matrícula inválida.');
      novaId = (await matriculasService.reativar(escola.id, usuario.id, id.data, validacao.data))
        .id;
    } else {
      novaId = (await matriculasService.matricular(escola.id, usuario.id, validacao.data)).id;
    }
  });
  if (problema) return erro(problema);

  // O primeiro mês é cobrado cheio: a mensalidade já sai agora (se o mês de início já chegou)
  await financeiroService.gerarMensalidades(escola.id, financeiroService.mesAtual(), novaId);

  revalidarTudo();
  redirect(`/painel/matriculas/${novaId}`);
}

/** Trancar, destrancar, trocar de turma e cancelar: um formulário por ação, com o campo "acao". */
export async function mudarMatricula(_estado: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { escola, usuario } = await exigirPapel(['DONO', 'GESTOR']);
  const id = idSchema.safeParse(dados.get('matriculaId'));
  if (!id.success) return erro('Matrícula inválida.');
  const motivo = motivoSchema.parse(texto(dados, 'motivo'));
  const acao = texto(dados, 'acao');

  let mensagem = '';
  const problema = await tentar(async () => {
    if (acao === 'trancar') {
      await matriculasService.trancar(escola.id, usuario.id, id.data, motivo);
      mensagem = 'Matrícula trancada.';
    } else if (acao === 'destrancar') {
      await matriculasService.destrancar(escola.id, usuario.id, id.data);
      mensagem = 'Matrícula destrancada.';
    } else if (acao === 'trocar') {
      const turma = idSchema.safeParse(dados.get('turmaId'));
      if (!turma.success) throw new matriculasService.ErroMatricula('Escolha a nova turma.');
      await matriculasService.trocarTurma(escola.id, usuario.id, id.data, turma.data);
      mensagem = 'Turma trocada.';
    } else if (acao === 'cancelar') {
      await matriculasService.cancelar(escola.id, usuario.id, id.data, motivo);
      mensagem = 'Matrícula cancelada.';
    } else {
      throw new matriculasService.ErroMatricula('Ação desconhecida.');
    }
  });
  if (problema) return erro(problema);

  revalidarTudo();
  return sucesso(mensagem);
}
