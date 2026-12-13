'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { erro, sucesso, type EstadoAcao } from '@/lib/acoes';
import { exigirPapel } from '@/lib/auth/sessao';
import { diaSemAulaSchema } from '@/modules/calendario/calendario.schemas';
import { ErroCalendario } from '@/modules/calendario/calendario.service';
import {
  adicionarDiaSemAula,
  agendarReposicao,
  desmarcarReposicao,
  ErroReposicao,
  retirarDiaSemAula,
} from './reposicoes.service';

// Reposições e calendário: só a gestão da escola (dono e gestor) agenda e mexe no calendário.

const P = '/painel/presenca';

function tratar(e: unknown): EstadoAcao {
  if (e instanceof ErroReposicao || e instanceof ErroCalendario) return erro(e.message);
  throw e;
}

export async function agendar(_estado: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const id = z.uuid().safeParse(dados.get('reposicaoId'));
  // A opção vem como "<turmaId>|<data>"
  const [turmaId, data] = String(dados.get('opcao') ?? '').split('|');
  const turma = z.uuid().safeParse(turmaId);
  const dia = z.iso.date().safeParse(data);
  if (!id.success) return erro('Reposição inválida.');
  if (!turma.success || !dia.success) return erro('Escolha a turma e a data.');

  try {
    await agendarReposicao(escola.id, id.data, turma.data, dia.data);
  } catch (e) {
    return tratar(e);
  }
  revalidatePath(P);
  redirect(`${P}?agendada=1`);
}

export async function desmarcar(_estado: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const id = z.uuid().safeParse(dados.get('reposicaoId'));
  if (!id.success) return erro('Reposição inválida.');
  try {
    await desmarcarReposicao(escola.id, id.data);
  } catch (e) {
    return tratar(e);
  }
  revalidatePath(P);
  return sucesso('Reposição desmarcada. O crédito voltou a ficar disponível.');
}

export async function adicionarDia(_estado: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const validacao = diaSemAulaSchema.safeParse({
    data: dados.get('data'),
    tipo: dados.get('tipo'),
    descricao: String(dados.get('descricao') ?? ''),
  });
  if (!validacao.success) return erro(validacao.error.issues[0]?.message ?? 'Confira os dados.');
  try {
    const { creditos } = await adicionarDiaSemAula(escola.id, validacao.data);
    revalidatePath(P);
    return sucesso(
      creditos > 0
        ? `Dia sem aula adicionado. ${creditos} crédito(s) de reposição gerado(s).`
        : 'Dia sem aula adicionado.',
    );
  } catch (e) {
    return tratar(e);
  }
}

export async function retirarDia(_estado: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const id = z.uuid().safeParse(dados.get('diaId'));
  if (!id.success) return erro('Dia inválido.');
  try {
    const { cancelados } = await retirarDiaSemAula(escola.id, id.data);
    revalidatePath(P);
    return sucesso(
      cancelados > 0
        ? `Dia retirado do calendário. ${cancelados} crédito(s) de reposição cancelado(s).`
        : 'Dia retirado do calendário.',
    );
  } catch (e) {
    return tratar(e);
  }
}
