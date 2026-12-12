'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { erro, sucesso, type EstadoAcao } from '@/lib/acoes';
import { exigirPapel } from '@/lib/auth/sessao';
import { turmaSchema } from './turmas.schemas';
import {
  arquivarTurma,
  atualizarTurma,
  criarTurma,
  ErroTurmas,
  reativarTurma,
} from './turmas.service';

// Só dono e gestor. A escola vem da sessão; o id da turma é conferido contra ela.

const idSchema = z.uuid();

/** Junta os campos repetidos do formulário (um por linha de horário). */
function lerTurma(dados: FormData) {
  const texto = (campo: string) => String(dados.get(campo) ?? '');
  const dias = dados.getAll('diaSemana').map(String);
  const inicios = dados.getAll('horaInicio').map(String);
  const fins = dados.getAll('horaFim').map(String);

  return turmaSchema.safeParse({
    nome: texto('nome'),
    modalidadeId: texto('modalidadeId'),
    nivelId: texto('nivelId'),
    professorId: texto('professorId'),
    professorDonoId: texto('professorDonoId'),
    capacidade: texto('capacidade'),
    idadeMin: texto('idadeMin'),
    idadeMax: texto('idadeMax'),
    horarios: dias.map((diaSemana, i) => ({
      diaSemana,
      horaInicio: inicios[i] ?? '',
      horaFim: fins[i] ?? '',
    })),
  });
}

export async function salvarTurma(_estado: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const validacao = lerTurma(dados);
  if (!validacao.success) return erro(validacao.error.issues[0]?.message ?? 'Confira os dados.');

  const turmaId = dados.get('turmaId');
  let novaId: string | null = null;
  try {
    if (turmaId) {
      const id = idSchema.safeParse(turmaId);
      if (!id.success) return erro('Turma inválida.');
      await atualizarTurma(escola.id, id.data, validacao.data);
    } else {
      novaId = (await criarTurma(escola.id, validacao.data)).id;
    }
  } catch (e) {
    if (e instanceof ErroTurmas) return erro(e.message);
    throw e;
  }

  revalidatePath('/painel/turmas', 'layout');
  // Turma nova: abre a página dela (redirect fica fora do try, porque funciona lançando um aviso)
  if (novaId) redirect(`/painel/turmas/${novaId}?criada=1`);
  return sucesso('Turma salva.');
}

export async function alterarSituacaoTurma(
  _estado: EstadoAcao,
  dados: FormData,
): Promise<EstadoAcao> {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const id = idSchema.safeParse(dados.get('turmaId'));
  if (!id.success) return erro('Turma inválida.');
  const arquivar = dados.get('acao') === 'arquivar';

  try {
    if (arquivar) await arquivarTurma(escola.id, id.data);
    else await reativarTurma(escola.id, id.data);
  } catch (e) {
    if (e instanceof ErroTurmas) return erro(e.message);
    throw e;
  }
  revalidatePath('/painel/turmas', 'layout');
  return sucesso(arquivar ? 'Turma arquivada.' : 'Turma reativada.');
}
