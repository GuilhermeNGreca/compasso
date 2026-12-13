import type { StatusReposicao } from '@/generated/prisma/client';
import { dataDoBancoParaIso, hojeIso, isoParaDataDoBanco } from '@/lib/dayjs';
import { emTransacao, type Db } from '@/lib/transacao';
import * as calendarioService from '@/modules/calendario/calendario.service';
import type { DadosDiaSemAula } from '@/modules/calendario/calendario.schemas';
import { buscarRegrasDoDono } from '@/modules/escolas/escolas.service';
import { listarAlunosAtivosDaTurma, turmasDoAluno } from '@/modules/matriculas/matriculas.service';
import { datasDeAulaEntre, diaDaSemana, somarDias } from '@/modules/turmas/horarios';
import { listarTurmasDaEscola } from '@/modules/turmas/turmas.service';
import * as reposicoesRepository from './reposicoes.repository';

export class ErroReposicao extends Error {}

/** Quantas datas, no máximo, oferecer por turma ao agendar. */
const DATAS_POR_TURMA = 6;

function limitesDoMesDe(data: string) {
  const inicio = `${data.slice(0, 7)}-01`;
  const fim = somarDias(somarDias(inicio, 31).slice(0, 7) + '-01', -1);
  return { inicio: isoParaDataDoBanco(inicio), fim: isoParaDataDoBanco(fim) };
}

type Regras = { reposicaoPrazoDias: number; reposicaoLimiteMes: number };

/**
 * O aluno ainda pode ganhar crédito por uma falta nesta data?
 * Limite de créditos por mês (pela data da falta), conforme as regras do dono do dinheiro.
 */
async function cabeNoLimite(
  escolaId: string,
  alunoId: string,
  data: string,
  regras: Regras,
  db: Db,
) {
  const { inicio, fim } = limitesDoMesDe(data);
  const usados = await reposicoesRepository.contarCreditosEntre(escolaId, alunoId, inicio, fim, db);
  return usados < regras.reposicaoLimiteMes;
}

function validadeDoCredito(data: string, regras: Regras) {
  const expira = somarDias(data, regras.reposicaoPrazoDias);
  const status: StatusReposicao = expira < hojeIso() ? 'EXPIRADA' : 'DISPONIVEL';
  return { expiraEm: isoParaDataDoBanco(expira), status };
}

/**
 * Depois de gravar a chamada: cada falta de aluno matriculado ganha crédito de reposição
 * (respeitando o limite do mês); falta corrigida para presença perde o crédito.
 */
export async function sincronizarCreditosDaChamada(
  escolaId: string,
  turma: { id: string; professorDonoId: string | null },
  data: string,
  marcacoes: { alunoId: string; presencaId: string; situacao: 'PRESENTE' | 'FALTA' }[],
  db: Db,
) {
  const regras = await buscarRegrasDoDono(escolaId, turma.professorDonoId);
  if (!regras) return { creditos: 0, semCredito: 0 };
  let creditos = 0;
  let semCredito = 0;

  for (const m of marcacoes) {
    const credito = await reposicoesRepository.buscarPorPresenca(m.presencaId, db);

    if (m.situacao === 'PRESENTE') {
      if (!credito || credito.status === 'CANCELADA' || credito.status === 'EXPIRADA') continue;
      if (credito.status === 'USADA') {
        throw new ErroReposicao(
          'Uma das faltas já teve a reposição feita: ela não pode virar presença.',
        );
      }
      await reposicoesRepository.atualizarReposicao(
        escolaId,
        credito.id,
        { status: 'CANCELADA', turmaDestinoId: null, dataAgendada: null },
        db,
      );
      continue;
    }

    // Falta: já tem crédito válido? Nada a fazer.
    if (credito && credito.status !== 'CANCELADA') continue;
    if (!(await cabeNoLimite(escolaId, m.alunoId, data, regras, db))) {
      semCredito++;
      continue;
    }
    const validade = validadeDoCredito(data, regras);
    if (credito) {
      await reposicoesRepository.atualizarReposicao(escolaId, credito.id, validade, db);
    } else {
      await reposicoesRepository.criarReposicao(
        {
          escolaId,
          alunoId: m.alunoId,
          turmaOrigemId: turma.id,
          dataFalta: isoParaDataDoBanco(data),
          presencaFaltaId: m.presencaId,
          ...validade,
        },
        db,
      );
    }
    creditos++;
  }
  return { creditos, semCredito };
}

/**
 * Coloca um dia sem aula no calendário. Se a regra do dono da turma mandar
 * ("dia sem aula gera reposição"), os alunos das turmas que teriam aula ganham crédito.
 */
export async function adicionarDiaSemAula(escolaId: string, dados: DadosDiaSemAula) {
  const turmas = (await listarTurmasDaEscola(escolaId)).filter(
    (t) => t.ativa && t.horarios.some((h) => h.diaSemana === diaDaSemana(dados.data)),
  );

  return emTransacao(async (tx) => {
    const dia = await calendarioService.criarDiaSemAula(escolaId, dados, tx);
    let creditos = 0;
    for (const turma of turmas) {
      const regras = await buscarRegrasDoDono(escolaId, turma.professorDonoId);
      if (!regras?.reposicaoEmDiaSemAula) continue;
      for (const aluno of await listarAlunosAtivosDaTurma(escolaId, turma.id)) {
        if (!(await cabeNoLimite(escolaId, aluno.id, dados.data, regras, tx))) continue;
        await reposicoesRepository.criarReposicao(
          {
            escolaId,
            alunoId: aluno.id,
            turmaOrigemId: turma.id,
            dataFalta: isoParaDataDoBanco(dados.data),
            diaSemAulaId: dia.id,
            ...validadeDoCredito(dados.data, regras),
          },
          tx,
        );
        creditos++;
      }
    }
    return { creditos };
  });
}

/** Retira o dia do calendário; os créditos que ele deu e ainda não foram usados caem. */
export async function retirarDiaSemAula(escolaId: string, id: string) {
  const dia = await calendarioService.buscarDiaSemAula(escolaId, id);
  if (!dia) throw new ErroReposicao('Dia não encontrado.');
  return emTransacao(async (tx) => {
    await calendarioService.retirarDiaSemAula(escolaId, id, tx);
    return { cancelados: await reposicoesRepository.cancelarCreditosDoDia(escolaId, id, tx) };
  });
}

/** Marca como expirados os créditos vencidos (rotina diária e antes de listar). */
export function expirarVencidas(escolaId: string) {
  return reposicoesRepository.expirarVencidas(escolaId, isoParaDataDoBanco(hojeIso()));
}

type ReposicaoDoBanco = NonNullable<
  Awaited<ReturnType<typeof reposicoesRepository.buscarReposicao>>
>;

function paraLinha(r: ReposicaoDoBanco) {
  const origem = r.turmaOrigem;
  return {
    id: r.id,
    aluno: r.aluno.nome,
    alunoId: r.aluno.id,
    turmaOrigem: origem.nome,
    modalidade: origem.nivel
      ? `${origem.modalidade.nome}, ${origem.nivel.nome}`
      : origem.modalidade.nome,
    dataFalta: dataDoBancoParaIso(r.dataFalta),
    motivo: r.diaSemAulaId ? ('DIA_SEM_AULA' as const) : ('FALTA' as const),
    expiraEm: dataDoBancoParaIso(r.expiraEm),
    status: r.status,
    turmaDestino: r.turmaDestino?.nome ?? null,
    dataAgendada: r.dataAgendada ? dataDoBancoParaIso(r.dataAgendada) : null,
  };
}

export type LinhaReposicao = ReturnType<typeof paraLinha>;

export async function listarReposicoes(escolaId: string, status: StatusReposicao[]) {
  await expirarVencidas(escolaId);
  const reposicoes = await reposicoesRepository.listarReposicoes(escolaId, status);
  return reposicoes.map(paraLinha);
}

/**
 * Onde o crédito pode ser usado: turmas ativas da mesma modalidade e nível, do mesmo
 * dono do dinheiro, em que o aluno não está matriculado; datas de aula de hoje até
 * o vencimento do crédito, fora dos dias sem aula e com vaga.
 */
export async function opcoesDeReposicao(escolaId: string, reposicaoId: string) {
  await expirarVencidas(escolaId);
  const reposicao = await reposicoesRepository.buscarReposicao(escolaId, reposicaoId);
  if (!reposicao) throw new ErroReposicao('Reposição não encontrada.');
  const linha = paraLinha(reposicao);
  if (reposicao.status !== 'DISPONIVEL') return { reposicao: linha, turmas: [] };

  const origem = reposicao.turmaOrigem;
  const hoje = hojeIso();
  const fim = linha.expiraEm;
  const jaMatriculado = await turmasDoAluno(escolaId, reposicao.alunoId);
  const turmas = (await listarTurmasDaEscola(escolaId)).filter(
    (t) =>
      t.ativa &&
      t.modalidadeId === origem.modalidadeId &&
      t.nivelId === origem.nivelId &&
      t.professorDonoId === origem.professorDonoId &&
      !jaMatriculado.has(t.id),
  );
  const semAula = await calendarioService.datasSemAulaEntre(escolaId, hoje, fim);
  const marcadas = await reposicoesRepository.listarMarcadasEntre(
    escolaId,
    turmas.map((t) => t.id),
    isoParaDataDoBanco(hoje),
    isoParaDataDoBanco(fim),
  );

  const opcoes = turmas
    .map((turma) => {
      const datas = datasDeAulaEntre(
        [...new Set(turma.horarios.map((h) => h.diaSemana))],
        hoje,
        fim,
      )
        .filter((d) => !semAula.has(d))
        .map((data) => {
          const naAula = marcadas.filter(
            (m) =>
              m.turmaDestinoId === turma.id &&
              m.dataAgendada &&
              dataDoBancoParaIso(m.dataAgendada) === data,
          );
          return {
            data,
            vagas: turma.capacidade - turma.ocupadas - naAula.length,
            jaMarcada: naAula.some((m) => m.alunoId === reposicao.alunoId),
          };
        })
        .filter((d) => d.vagas > 0 && !d.jaMarcada)
        .slice(0, DATAS_POR_TURMA);
      return { id: turma.id, nome: turma.nome, horarios: turma.horarios, datas };
    })
    .filter((t) => t.datas.length > 0);

  return { reposicao: linha, turmas: opcoes };
}

export async function agendarReposicao(
  escolaId: string,
  reposicaoId: string,
  turmaDestinoId: string,
  data: string,
) {
  const { reposicao, turmas } = await opcoesDeReposicao(escolaId, reposicaoId);
  if (reposicao.status !== 'DISPONIVEL') {
    throw new ErroReposicao('Este crédito não está disponível para agendar.');
  }
  const turma = turmas.find((t) => t.id === turmaDestinoId);
  if (!turma || !turma.datas.some((d) => d.data === data)) {
    throw new ErroReposicao(
      'Escolha uma turma e uma data da lista (com vaga e antes do vencimento).',
    );
  }
  await reposicoesRepository.atualizarReposicao(escolaId, reposicaoId, {
    status: 'AGENDADA',
    turmaDestinoId,
    dataAgendada: isoParaDataDoBanco(data),
  });
  return { turma: turma.nome, data };
}

export async function desmarcarReposicao(escolaId: string, reposicaoId: string) {
  const reposicao = await reposicoesRepository.buscarReposicao(escolaId, reposicaoId);
  if (!reposicao || reposicao.status !== 'AGENDADA') {
    throw new ErroReposicao('Só dá para desmarcar uma reposição agendada.');
  }
  const vencida = dataDoBancoParaIso(reposicao.expiraEm) < hojeIso();
  await reposicoesRepository.atualizarReposicao(escolaId, reposicaoId, {
    status: vencida ? 'EXPIRADA' : 'DISPONIVEL',
    turmaDestinoId: null,
    dataAgendada: null,
  });
}

/** Alunos que vêm repor nesta aula (aparecem na chamada como "reposição"). */
export async function reposicoesDaAula(escolaId: string, turmaId: string, data: string) {
  const dia = isoParaDataDoBanco(data);
  const marcadas = await reposicoesRepository.listarMarcadasEntre(escolaId, [turmaId], dia, dia);
  return marcadas.map((m) => ({ reposicaoId: m.id, alunoId: m.alunoId, nome: m.aluno.nome }));
}

/** A chamada da turma de destino foi feita: a reposição conta como usada (veio ou não). */
export async function marcarReposicoesUsadas(escolaId: string, reposicaoIds: string[], db: Db) {
  for (const id of reposicaoIds) {
    await reposicoesRepository.atualizarReposicao(escolaId, id, { status: 'USADA' }, db);
  }
}
