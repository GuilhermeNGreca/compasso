'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { erro, sucesso, type EstadoAcao } from '@/lib/acoes';
import { exigirPapel } from '@/lib/auth/sessao';
import { formatarMoeda } from '@/lib/format';
import { despesaSchema } from '@/modules/financeiro/financeiro.schemas';
import { exigirProfessor } from '@/modules/professores/acesso';
import { eventoSchema } from './eventos.schemas';
import {
  adicionarParticipantes,
  adicionarTurma,
  atualizarEvento,
  cancelarEvento,
  criarEvento,
  ErroEvento,
  lancarDespesa,
  removerParticipante,
  type Quem,
} from './eventos.service';

/**
 * As telas de eventos existem no painel (escola) e na área do professor independente.
 * O campo "area" diz de onde veio o pedido, e o papel é conferido na sessão:
 * ninguém consegue agir por uma área que não é a sua.
 */
async function quemEsta(dados: FormData) {
  if (dados.get('area') === 'professor') {
    const { escola, professor } = await exigirProfessor({ soIndependente: true });
    return {
      escolaId: escola.id,
      quem: { professorId: professor.id } as Quem,
      base: '/professor/eventos',
    };
  }
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  return { escolaId: escola.id, quem: { professorId: null } as Quem, base: '/painel/eventos' };
}

function lerEvento(dados: FormData) {
  const texto = (c: string) => String(dados.get(c) ?? '');
  return eventoSchema.safeParse({
    nome: texto('nome'),
    data: texto('data'),
    hora: texto('hora'),
    local: texto('local'),
    descricao: texto('descricao'),
    valorCentavos: texto('valor'),
    vencimento: texto('vencimento'),
  });
}

function tratar(e: unknown): EstadoAcao {
  if (e instanceof ErroEvento) return erro(e.message);
  throw e;
}

export async function salvarEvento(_estado: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { escolaId, quem, base } = await quemEsta(dados);
  const validacao = lerEvento(dados);
  if (!validacao.success) return erro(validacao.error.issues[0]?.message ?? 'Confira os dados.');

  const eventoId = dados.get('eventoId');
  if (!eventoId) {
    const id = await criarEvento(escolaId, quem, validacao.data);
    revalidatePath(base);
    redirect(`${base}/${id}?criado=1`);
  }
  const id = z.uuid().safeParse(eventoId);
  if (!id.success) return erro('Evento inválido.');
  try {
    await atualizarEvento(escolaId, id.data, quem, validacao.data);
  } catch (e) {
    return tratar(e);
  }
  revalidatePath(base);
  return sucesso('Evento salvo.');
}

/** Participantes: "adicionar" (um aluno), "turma" (turma inteira) ou "remover". */
export async function mudarParticipantes(
  _estado: EstadoAcao,
  dados: FormData,
): Promise<EstadoAcao> {
  const { escolaId, quem, base } = await quemEsta(dados);
  const id = z.uuid().safeParse(dados.get('eventoId'));
  if (!id.success) return erro('Evento inválido.');
  const alvo = z.uuid().safeParse(dados.get('alvoId'));
  if (!alvo.success)
    return erro(dados.get('acao') === 'turma' ? 'Escolha a turma.' : 'Escolha o aluno.');

  try {
    let mensagem: string;
    if (dados.get('acao') === 'remover') {
      await removerParticipante(escolaId, id.data, quem, alvo.data);
      mensagem = 'Participante retirado. A cobrança dele foi cancelada.';
    } else {
      const r =
        dados.get('acao') === 'turma'
          ? await adicionarTurma(escolaId, id.data, quem, alvo.data)
          : await adicionarParticipantes(escolaId, id.data, quem, [alvo.data]);
      mensagem =
        r.adicionados > 0
          ? `${r.adicionados} participante(s) adicionado(s).`
          : 'Esses alunos já estavam no evento.';
      if (r.adicionados > 0 && r.jaEstavam > 0) mensagem += ` ${r.jaEstavam} já estava(m).`;
    }
    revalidatePath(base);
    return sucesso(mensagem);
  } catch (e) {
    return tratar(e);
  }
}

export async function cancelar(_estado: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { escolaId, quem, base } = await quemEsta(dados);
  const id = z.uuid().safeParse(dados.get('eventoId'));
  if (!id.success) return erro('Evento inválido.');
  try {
    const canceladas = await cancelarEvento(escolaId, id.data, quem);
    revalidatePath(base);
    return sucesso(
      canceladas > 0
        ? `Evento cancelado. ${canceladas} cobrança(s) em aberto cancelada(s).`
        : 'Evento cancelado.',
    );
  } catch (e) {
    return tratar(e);
  }
}

export async function lancarDespesaDoEvento(
  _estado: EstadoAcao,
  dados: FormData,
): Promise<EstadoAcao> {
  const { escolaId, quem, base } = await quemEsta(dados);
  const id = z.uuid().safeParse(dados.get('eventoId'));
  if (!id.success) return erro('Evento inválido.');
  const validacao = despesaSchema.safeParse({
    descricao: String(dados.get('descricao') ?? ''),
    categoria: String(dados.get('categoria') ?? ''),
    valorCentavos: String(dados.get('valor') ?? ''),
    data: String(dados.get('data') ?? ''),
  });
  if (!validacao.success) return erro(validacao.error.issues[0]?.message ?? 'Confira os dados.');
  try {
    await lancarDespesa(escolaId, id.data, quem, validacao.data);
  } catch (e) {
    return tratar(e);
  }
  revalidatePath(base);
  return sucesso(`Despesa de ${formatarMoeda(validacao.data.valorCentavos)} lançada no evento.`);
}
