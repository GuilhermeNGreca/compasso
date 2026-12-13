import { hojeIso, isoParaDataDoBanco } from '@/lib/dayjs';
import { emTransacao } from '@/lib/transacao';
import { datasSemAulaEntre } from '@/modules/calendario/calendario.service';
import { experimentaisDaAula } from '@/modules/leads/leads.service';
import { listarAlunosAtivosDaTurma } from '@/modules/matriculas/matriculas.service';
import {
  marcarReposicoesUsadas,
  reposicoesDaAula,
  sincronizarCreditosDaChamada,
} from '@/modules/reposicoes/reposicoes.service';
import { ultimasDatasDeAula } from '@/modules/turmas/horarios';
import { buscarTurma } from '@/modules/turmas/turmas.service';
import * as presencasRepository from './presencas.repository';

export class ErroPresenca extends Error {}

/** Quantas aulas para trás dá para fazer (ou corrigir) a chamada. */
const AULAS_PARA_TRAS = 8;

/**
 * Confere a turma da chamada. `professorId` preenchido: só a turma em que ele dá aula.
 * Vazio: gestão da escola (qualquer turma). Devolve as últimas datas de aula,
 * sem os dias sem aula do calendário.
 */
async function conferirTurma(escolaId: string, turmaId: string, professorId: string | null) {
  const turma = await buscarTurma(escolaId, turmaId);
  if (!turma || !turma.ativa) throw new ErroPresenca('Turma não encontrada.');
  if (professorId && turma.professorId !== professorId) {
    throw new ErroPresenca('Você não dá aula nesta turma.');
  }
  const hoje = hojeIso();
  // Pega datas a mais e tira as que caíram em dia sem aula
  const candidatas = ultimasDatasDeAula(
    [...new Set(turma.horarios.map((h) => h.diaSemana))],
    hoje,
    AULAS_PARA_TRAS * 2,
  );
  const maisAntiga = candidatas[candidatas.length - 1] ?? hoje;
  const semAula = await datasSemAulaEntre(escolaId, maisAntiga, hoje);
  const datas = candidatas.filter((d) => !semAula.has(d)).slice(0, AULAS_PARA_TRAS);
  return { turma, datas };
}

/** Matriculados da turma e alunos que vêm repor nesta data. */
async function alunosDaAula(escolaId: string, turmaId: string, data: string) {
  const [matriculados, reposicoes] = await Promise.all([
    listarAlunosAtivosDaTurma(escolaId, turmaId),
    reposicoesDaAula(escolaId, turmaId, data),
  ]);
  return { matriculados, reposicoes };
}

export type ChamadaAberta = Awaited<ReturnType<typeof abrirChamada>>;

/** Dados da chamada de uma aula: alunos (e reposições) e o que já foi marcado. */
export async function abrirChamada(
  escolaId: string,
  turmaId: string,
  professorId: string | null,
  dataPedida: string | null,
) {
  const { turma, datas } = await conferirTurma(escolaId, turmaId, professorId);
  const data = dataPedida && datas.includes(dataPedida) ? dataPedida : (datas[0] ?? null);
  if (!data) {
    return {
      turma: { id: turma.id, nome: turma.nome },
      datas,
      data,
      jaFeita: false,
      alunos: [],
      experimentais: [],
    };
  }

  const { matriculados, reposicoes } = await alunosDaAula(escolaId, turmaId, data);
  // Interessados com aula experimental marcada: só aparecem como aviso, sem chamada
  const experimentais = await experimentaisDaAula(escolaId, turmaId, data);
  const marcadas = await presencasRepository.listarPresencasDoDia(
    escolaId,
    turmaId,
    isoParaDataDoBanco(data),
  );
  const situacaoDe = new Map(marcadas.map((p) => [p.alunoId, p.situacao]));
  const situacao = (alunoId: string) => {
    const s = situacaoDe.get(alunoId);
    if (!s) return null;
    return s === 'FALTA' ? ('FALTA' as const) : ('PRESENTE' as const);
  };

  return {
    turma: { id: turma.id, nome: turma.nome },
    datas,
    data,
    jaFeita: marcadas.length > 0,
    experimentais: experimentais.map((e) => e.nome),
    alunos: [
      ...matriculados.map((a) => ({
        id: a.id,
        nome: a.nome,
        reposicao: false,
        situacao: situacao(a.id),
      })),
      ...reposicoes.map((r) => ({
        id: r.alunoId,
        nome: r.nome,
        reposicao: true,
        situacao: situacao(r.alunoId),
      })),
    ],
  };
}

/**
 * Grava a chamada de uma aula. A data precisa ser um dia de aula da turma, de hoje
 * para trás; os alunos são os matriculados (ativos) e os que vieram repor.
 * Fazer de novo a chamada do mesmo dia corrige as marcações.
 * Falta de matriculado gera crédito de reposição (regras do dono do dinheiro).
 */
export async function registrarChamada(
  escolaId: string,
  dados: {
    turmaId: string;
    professorId: string | null;
    registradoPorId: string;
    data: string;
    marcacoes: { alunoId: string; situacao: 'PRESENTE' | 'FALTA' }[];
  },
) {
  const { turma, datas } = await conferirTurma(escolaId, dados.turmaId, dados.professorId);
  if (!datas.includes(dados.data)) {
    throw new ErroPresenca('Escolha um dia de aula desta turma, de hoje para trás.');
  }
  const { matriculados, reposicoes } = await alunosDaAula(escolaId, dados.turmaId, dados.data);
  const todos = [
    ...matriculados.map((a) => ({ id: a.id, nome: a.nome })),
    ...reposicoes.map((r) => ({ id: r.alunoId, nome: r.nome })),
  ];
  const ids = new Set(todos.map((a) => a.id));
  if (dados.marcacoes.length === 0) throw new ErroPresenca('Marque a presença dos alunos.');
  if (dados.marcacoes.some((m) => !ids.has(m.alunoId))) {
    throw new ErroPresenca('Há aluno que não é desta turma.');
  }
  const faltando = todos.filter((a) => !dados.marcacoes.some((m) => m.alunoId === a.id));
  if (faltando.length > 0) {
    throw new ErroPresenca(
      `Marque presença ou falta de ${faltando.map((a) => a.nome).join(', ')}.`,
    );
  }
  const deReposicao = new Set(reposicoes.map((r) => r.alunoId));

  const data = isoParaDataDoBanco(dados.data);
  const creditos = await emTransacao(async (tx) => {
    const doTurma: { alunoId: string; presencaId: string; situacao: 'PRESENTE' | 'FALTA' }[] = [];
    for (const marcacao of dados.marcacoes) {
      const repondo = deReposicao.has(marcacao.alunoId);
      const presenca = await presencasRepository.salvarPresenca(
        {
          escolaId,
          turmaId: dados.turmaId,
          alunoId: marcacao.alunoId,
          data,
          // Quem veio repor fica como REPOSICAO; falta em reposição não gera crédito novo
          situacao: repondo && marcacao.situacao === 'PRESENTE' ? 'REPOSICAO' : marcacao.situacao,
          registradoPorId: dados.registradoPorId,
        },
        tx,
      );
      if (!repondo) doTurma.push({ ...marcacao, presencaId: presenca.id });
    }
    await marcarReposicoesUsadas(
      escolaId,
      reposicoes.map((r) => r.reposicaoId),
      tx,
    );
    return sincronizarCreditosDaChamada(escolaId, turma, dados.data, doTurma, tx);
  });

  return {
    presentes: dados.marcacoes.filter((m) => m.situacao === 'PRESENTE').length,
    faltas: dados.marcacoes.filter((m) => m.situacao === 'FALTA').length,
    ...creditos,
  };
}

/** Ids das turmas com chamada feita no dia. */
export async function turmasComChamadaNoDia(escolaId: string, data: string) {
  const turmas = await presencasRepository.listarTurmasComChamada(
    escolaId,
    isoParaDataDoBanco(data),
  );
  return new Set(turmas.map((t) => t.turmaId));
}
