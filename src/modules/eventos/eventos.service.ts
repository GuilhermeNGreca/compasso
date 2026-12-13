import { dataDoBancoParaIso, dayjs, FUSO_HORARIO, isoParaDataDoBanco } from '@/lib/dayjs';
import { emTransacao } from '@/lib/transacao';
import { listarAlunosAtivosParaEscolha } from '@/modules/alunos/alunos.service';
import * as financeiroService from '@/modules/financeiro/financeiro.service';
import { listarAlunosAtivosDaTurma } from '@/modules/matriculas/matriculas.service';
import { listarTurmasDaEscola } from '@/modules/turmas/turmas.service';
import type { DadosEvento } from './eventos.schemas';
import * as eventosRepository from './eventos.repository';

export class ErroEvento extends Error {}

/**
 * Quem está mexendo: a gestão da escola (professorId null) ou um professor independente.
 * Cada um só gerencia os próprios eventos; a escola vê também os dos independentes.
 */
export type Quem = { professorId: string | null };

type EventoDoBanco = NonNullable<Awaited<ReturnType<typeof eventosRepository.buscarEvento>>>;

function paraLinha(e: EventoDoBanco) {
  const quando = dayjs(e.data).tz(FUSO_HORARIO);
  return {
    id: e.id,
    nome: e.nome,
    data: quando.format('YYYY-MM-DD'),
    hora: quando.format('HH:mm'),
    local: e.local,
    descricao: e.descricao,
    valorCentavos: e.valorCentavos,
    vencimento: e.vencimento ? dataDoBancoParaIso(e.vencimento) : null,
    cancelado: e.canceladoEm !== null,
    professorDonoId: e.professorDonoId,
    donoDoDinheiro: e.professorDono?.nome ?? null,
    participantes: e._count.participantes,
  };
}

export type LinhaEvento = ReturnType<typeof paraLinha>;

function paraBanco(dados: DadosEvento) {
  return {
    nome: dados.nome,
    data: dayjs.tz(`${dados.data} ${dados.hora}`, FUSO_HORARIO).toDate(),
    local: dados.local,
    descricao: dados.descricao,
    valorCentavos: dados.valorCentavos,
    vencimento: dados.vencimento ? isoParaDataDoBanco(dados.vencimento) : null,
  };
}

/** Escola: todos os eventos (os dela e os dos independentes). Independente: só os dele. */
export async function listarEventos(escolaId: string, quem: Quem) {
  const eventos = await eventosRepository.listarEventos(escolaId, quem.professorId ?? undefined);
  return eventos.map(paraLinha);
}

/** Evento que a pessoa pode ver (o independente só vê os dele). */
export async function buscarEvento(escolaId: string, id: string, quem: Quem) {
  const evento = await eventosRepository.buscarEvento(escolaId, id);
  if (!evento) return null;
  if (quem.professorId && evento.professorDonoId !== quem.professorId) return null;
  return paraLinha(evento);
}

export function podeGerenciar(evento: { professorDonoId: string | null }, quem: Quem) {
  return evento.professorDonoId === quem.professorId;
}

async function exigirGerencia(escolaId: string, id: string, quem: Quem) {
  const evento = await buscarEvento(escolaId, id, quem);
  if (!evento) throw new ErroEvento('Evento não encontrado.');
  if (!podeGerenciar(evento, quem)) {
    throw new ErroEvento('Este evento é de um professor independente: só ele pode alterar.');
  }
  if (evento.cancelado) throw new ErroEvento('Este evento foi cancelado.');
  return evento;
}

/** O dono do dinheiro do evento é sempre quem cria (escola ou o independente logado). */
export async function criarEvento(escolaId: string, quem: Quem, dados: DadosEvento) {
  const evento = await eventosRepository.criarEvento(escolaId, quem.professorId, paraBanco(dados));
  return evento.id;
}

export async function atualizarEvento(
  escolaId: string,
  id: string,
  quem: Quem,
  dados: DadosEvento,
) {
  const evento = await exigirGerencia(escolaId, id, quem);
  const mudouCobranca =
    dados.valorCentavos !== evento.valorCentavos || dados.vencimento !== evento.vencimento;
  if (
    mudouCobranca &&
    evento.participantes > 0 &&
    (evento.valorCentavos > 0 || dados.valorCentavos > 0)
  ) {
    throw new ErroEvento(
      'Valor e vencimento não mudam depois que há participantes (as cobranças já foram geradas).',
    );
  }
  await eventosRepository.atualizarEvento(escolaId, id, paraBanco(dados));
}

/** Cancela o evento e as cobranças ainda não pagas. */
export async function cancelarEvento(escolaId: string, id: string, quem: Quem) {
  await exigirGerencia(escolaId, id, quem);
  return emTransacao(async (tx) => {
    await eventosRepository.cancelarEvento(escolaId, id, tx);
    return financeiroService.cancelarCobrancasDoEvento(escolaId, id, null, tx);
  });
}

/**
 * Quem pode participar: evento da escola, qualquer aluno ativo (ou turma ativa);
 * evento de independente, só alunos das turmas dele.
 */
export async function opcoesDeParticipantes(escolaId: string, evento: LinhaEvento) {
  const turmas = (await listarTurmasDaEscola(escolaId)).filter(
    (t) => t.ativa && (!evento.professorDonoId || t.professorDonoId === evento.professorDonoId),
  );
  if (!evento.professorDonoId) {
    const alunos = await listarAlunosAtivosParaEscolha(escolaId);
    return { turmas: turmas.map((t) => ({ id: t.id, nome: t.nome })), alunos };
  }
  const porId = new Map<string, { id: string; nome: string }>();
  for (const turma of turmas) {
    for (const a of await listarAlunosAtivosDaTurma(escolaId, turma.id)) {
      porId.set(a.id, { id: a.id, nome: a.nome });
    }
  }
  return {
    turmas: turmas.map((t) => ({ id: t.id, nome: t.nome })),
    alunos: [...porId.values()].sort((a, b) => a.nome.localeCompare(b.nome)),
  };
}

export async function listarParticipantes(escolaId: string, eventoId: string) {
  const participantes = await eventosRepository.listarParticipantes(escolaId, eventoId);
  return participantes.map((p) => ({ id: p.aluno.id, nome: p.aluno.nome }));
}

/** Coloca alunos no evento; em evento pago, cada um ganha a cobrança da participação. */
export async function adicionarParticipantes(
  escolaId: string,
  id: string,
  quem: Quem,
  alunoIds: string[],
) {
  const evento = await exigirGerencia(escolaId, id, quem);
  const { alunos } = await opcoesDeParticipantes(escolaId, evento);
  const permitidos = new Set(alunos.map((a) => a.id));
  if (alunoIds.length === 0 || alunoIds.some((a) => !permitidos.has(a))) {
    throw new ErroEvento('Escolha alunos ativos que podem participar deste evento.');
  }
  const jaEstao = new Set((await listarParticipantes(escolaId, id)).map((p) => p.id));
  const novos = [...new Set(alunoIds)].filter((a) => !jaEstao.has(a));

  await emTransacao(async (tx) => {
    for (const alunoId of novos) {
      await eventosRepository.adicionarParticipante(escolaId, id, alunoId, tx);
      if (evento.valorCentavos > 0 && evento.vencimento) {
        await financeiroService.cobrarParticipacaoNoEvento(
          escolaId,
          {
            eventoId: id,
            alunoId,
            professorDonoId: evento.professorDonoId,
            nomeDoEvento: evento.nome,
            valorCentavos: evento.valorCentavos,
            vencimento: evento.vencimento,
          },
          tx,
        );
      }
    }
  });
  return { adicionados: novos.length, jaEstavam: alunoIds.length - novos.length };
}

export async function adicionarTurma(escolaId: string, id: string, quem: Quem, turmaId: string) {
  const evento = await exigirGerencia(escolaId, id, quem);
  const { turmas } = await opcoesDeParticipantes(escolaId, evento);
  if (!turmas.some((t) => t.id === turmaId)) throw new ErroEvento('Turma não encontrada.');
  const alunos = await listarAlunosAtivosDaTurma(escolaId, turmaId);
  if (alunos.length === 0) throw new ErroEvento('Esta turma não tem alunos ativos.');
  return adicionarParticipantes(
    escolaId,
    id,
    quem,
    alunos.map((a) => a.id),
  );
}

/** Tira o aluno do evento e cancela a cobrança. Quem já pagou não sai pelo sistema. */
export async function removerParticipante(
  escolaId: string,
  id: string,
  quem: Quem,
  alunoId: string,
) {
  await exigirGerencia(escolaId, id, quem);
  if (await financeiroService.eventoTemPagamento(escolaId, id, alunoId)) {
    throw new ErroEvento('Este aluno já pagou o evento: combine a devolução antes de tirá-lo.');
  }
  await emTransacao(async (tx) => {
    await eventosRepository.removerParticipante(escolaId, id, alunoId, tx);
    await financeiroService.cancelarCobrancasDoEvento(escolaId, id, alunoId, tx);
  });
}

export async function lancarDespesa(
  escolaId: string,
  id: string,
  quem: Quem,
  dados: { descricao: string; categoria: string; valorCentavos: number; data: string },
) {
  const evento = await exigirGerencia(escolaId, id, quem);
  await financeiroService.lancarDespesaDoEvento(escolaId, evento, dados);
}
