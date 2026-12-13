import type { StatusLead } from '@/generated/prisma/client';
import { dayjs, FUSO_HORARIO, hojeIso } from '@/lib/dayjs';
import { datasSemAulaEntre } from '@/modules/calendario/calendario.service';
import { datasDeAulaEntre, diaDaSemana, somarDias } from '@/modules/turmas/horarios';
import { listarTurmasDaEscola } from '@/modules/turmas/turmas.service';
import type { DadosLead } from './leads.schemas';
import * as leadsRepository from './leads.repository';

export class ErroLead extends Error {}

/** Até quantos dias à frente dá para marcar a aula experimental. */
const DIAS_PARA_FRENTE = 21;

type LeadDoBanco = NonNullable<Awaited<ReturnType<typeof leadsRepository.buscarLead>>>;

function paraLinha(lead: LeadDoBanco) {
  const quando = lead.dataAulaExperimental
    ? dayjs(lead.dataAulaExperimental).tz(FUSO_HORARIO)
    : null;
  return {
    id: lead.id,
    nome: lead.nome,
    telefone: lead.telefone,
    email: lead.email,
    modalidadeInteresse: lead.modalidadeInteresse,
    origem: lead.origem,
    observacoes: lead.observacoes,
    status: lead.status,
    motivoPerda: lead.motivoPerda,
    alunoId: lead.alunoId,
    criadoEm: lead.criadoEm,
    aulaExperimental:
      quando && lead.turmaExperimental
        ? {
            turma: lead.turmaExperimental.nome,
            data: quando.format('YYYY-MM-DD'),
            hora: quando.format('HH:mm'),
          }
        : null,
  };
}

export type LinhaLead = ReturnType<typeof paraLinha>;

export async function listarLeads(escolaId: string, status: StatusLead | null) {
  const leads = await leadsRepository.listarLeads(escolaId, status);
  return leads.map(paraLinha);
}

export async function contarPorStatus(escolaId: string) {
  const grupos = await leadsRepository.contarPorStatus(escolaId);
  const total = (s: StatusLead) => grupos.find((g) => g.status === s)?.total ?? 0;
  return {
    NOVO: total('NOVO'),
    CONTATADO: total('CONTATADO'),
    AULA_EXPERIMENTAL: total('AULA_EXPERIMENTAL'),
    MATRICULADO: total('MATRICULADO'),
    PERDIDO: total('PERDIDO'),
  };
}

export async function buscarLead(escolaId: string, id: string) {
  const lead = await leadsRepository.buscarLead(escolaId, id);
  return lead ? paraLinha(lead) : null;
}

async function exigirLead(escolaId: string, id: string) {
  const lead = await leadsRepository.buscarLead(escolaId, id);
  if (!lead) throw new ErroLead('Interessado não encontrado.');
  return lead;
}

export async function cadastrarLead(escolaId: string, dados: DadosLead) {
  const lead = await leadsRepository.criarLead(escolaId, dados);
  return lead.id;
}

export async function atualizarDados(escolaId: string, id: string, dados: DadosLead) {
  await exigirLead(escolaId, id);
  await leadsRepository.atualizarLead(escolaId, id, dados);
}

export async function marcarContatado(escolaId: string, id: string) {
  const lead = await exigirLead(escolaId, id);
  if (lead.status !== 'NOVO')
    throw new ErroLead('Só um interessado novo pode ser marcado como contatado.');
  await leadsRepository.atualizarLead(escolaId, id, { status: 'CONTATADO' });
}

/**
 * Aulas em que dá para marcar a experimental: turmas ativas com vaga, nos próximos
 * dias de aula (a partir de hoje), fora dos dias sem aula do calendário.
 */
export async function opcoesDeAulaExperimental(escolaId: string) {
  const hoje = hojeIso();
  const fim = somarDias(hoje, DIAS_PARA_FRENTE);
  const [turmas, semAula] = await Promise.all([
    listarTurmasDaEscola(escolaId),
    datasSemAulaEntre(escolaId, hoje, fim),
  ]);
  return turmas
    .filter((t) => t.ativa && t.ocupadas < t.capacidade)
    .flatMap((t) =>
      datasDeAulaEntre([...new Set(t.horarios.map((h) => h.diaSemana))], hoje, fim)
        .filter((d) => !semAula.has(d))
        .map((data) => {
          const horario = t.horarios.find((h) => h.diaSemana === diaDaSemana(data));
          return {
            turmaId: t.id,
            turma: t.nome,
            modalidade: t.modalidade,
            data,
            hora: horario?.horaInicio ?? '00:00',
          };
        }),
    )
    .sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora));
}

export async function agendarAulaExperimental(
  escolaId: string,
  id: string,
  turmaId: string,
  data: string,
) {
  const lead = await exigirLead(escolaId, id);
  if (lead.status === 'MATRICULADO' || lead.status === 'PERDIDO') {
    throw new ErroLead('Reabra o interessado antes de marcar a aula.');
  }
  const opcao = (await opcoesDeAulaExperimental(escolaId)).find(
    (o) => o.turmaId === turmaId && o.data === data,
  );
  if (!opcao) throw new ErroLead('Escolha uma aula da lista (turma com vaga, nos próximos dias).');
  await leadsRepository.atualizarLead(escolaId, id, {
    status: 'AULA_EXPERIMENTAL',
    turmaExperimentalId: turmaId,
    dataAulaExperimental: dayjs.tz(`${data} ${opcao.hora}`, FUSO_HORARIO).toDate(),
  });
  return opcao;
}

export async function marcarPerdido(escolaId: string, id: string, motivo: string | null) {
  const lead = await exigirLead(escolaId, id);
  if (lead.status === 'MATRICULADO') throw new ErroLead('Este interessado já virou aluno.');
  await leadsRepository.atualizarLead(escolaId, id, { status: 'PERDIDO', motivoPerda: motivo });
}

export async function reabrir(escolaId: string, id: string) {
  const lead = await exigirLead(escolaId, id);
  if (lead.status !== 'PERDIDO') throw new ErroLead('Só um interessado perdido pode ser reaberto.');
  await leadsRepository.atualizarLead(escolaId, id, { status: 'CONTATADO', motivoPerda: null });
}

/** Depois de cadastrar o aluno a partir do interessado: liga os dois e fecha o funil. */
export async function registrarQueVirouAluno(escolaId: string, id: string, alunoId: string) {
  const lead = await exigirLead(escolaId, id);
  if (lead.alunoId) return;
  await leadsRepository.atualizarLead(escolaId, id, {
    status: 'MATRICULADO',
    alunoId,
    motivoPerda: null,
  });
}

/** Quem vem fazer aula experimental nesta turma, neste dia (aparece na chamada). */
export async function experimentaisDaAula(escolaId: string, turmaId: string, data: string) {
  const inicio = dayjs.tz(`${data} 00:00`, FUSO_HORARIO);
  return leadsRepository.listarExperimentaisEntre(
    escolaId,
    turmaId,
    inicio.toDate(),
    inicio.add(1, 'day').toDate(),
  );
}
