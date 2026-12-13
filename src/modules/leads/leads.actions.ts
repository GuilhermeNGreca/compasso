'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { erro, sucesso, type EstadoAcao } from '@/lib/acoes';
import { exigirPapel } from '@/lib/auth/sessao';
import { formatarData } from '@/lib/format';
import { leadSchema } from './leads.schemas';
import {
  agendarAulaExperimental,
  atualizarDados,
  cadastrarLead,
  ErroLead,
  marcarContatado,
  marcarPerdido,
  reabrir,
} from './leads.service';

const L = '/painel/leads';

function lerLead(dados: FormData) {
  const texto = (campo: string) => String(dados.get(campo) ?? '');
  return leadSchema.safeParse({
    nome: texto('nome'),
    telefone: texto('telefone'),
    email: texto('email'),
    modalidadeInteresse: texto('modalidadeInteresse'),
    origem: texto('origem'),
    observacoes: texto('observacoes'),
  });
}

export async function novoLead(_estado: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const validacao = lerLead(dados);
  if (!validacao.success) return erro(validacao.error.issues[0]?.message ?? 'Confira os dados.');
  const id = await cadastrarLead(escola.id, validacao.data);
  revalidatePath(L);
  redirect(`${L}/${id}?novo=1`);
}

export async function salvarLead(_estado: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const id = z.uuid().safeParse(dados.get('leadId'));
  if (!id.success) return erro('Interessado inválido.');
  const validacao = lerLead(dados);
  if (!validacao.success) return erro(validacao.error.issues[0]?.message ?? 'Confira os dados.');
  try {
    await atualizarDados(escola.id, id.data, validacao.data);
  } catch (e) {
    if (e instanceof ErroLead) return erro(e.message);
    throw e;
  }
  revalidatePath(L);
  return sucesso('Dados salvos.');
}

/** Muda a etapa no funil: contatado, aula experimental, perdido ou reabrir. */
export async function mudarLead(_estado: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const id = z.uuid().safeParse(dados.get('leadId'));
  if (!id.success) return erro('Interessado inválido.');
  const leadId = id.data;

  try {
    switch (dados.get('acao')) {
      case 'contatado':
        await marcarContatado(escola.id, leadId);
        revalidatePath(L);
        return sucesso('Marcado como contatado.');
      case 'agendar': {
        // A aula vem como "<turmaId>|<data>"
        const [turmaId, data] = String(dados.get('aula') ?? '').split('|');
        const turma = z.uuid().safeParse(turmaId);
        const dia = z.iso.date().safeParse(data);
        if (!turma.success || !dia.success) return erro('Escolha a aula.');
        const aula = await agendarAulaExperimental(escola.id, leadId, turma.data, dia.data);
        revalidatePath(L);
        return sucesso(
          `Aula experimental marcada: ${aula.turma}, ${formatarData(aula.data)} às ${aula.hora}.`,
        );
      }
      case 'perdido': {
        const motivo =
          String(dados.get('motivo') ?? '')
            .trim()
            .slice(0, 200) || null;
        await marcarPerdido(escola.id, leadId, motivo);
        revalidatePath(L);
        return sucesso('Marcado como perdido.');
      }
      case 'reabrir':
        await reabrir(escola.id, leadId);
        revalidatePath(L);
        return sucesso('Interessado reaberto.');
      default:
        return erro('Ação inválida.');
    }
  } catch (e) {
    if (e instanceof ErroLead) return erro(e.message);
    throw e;
  }
}
