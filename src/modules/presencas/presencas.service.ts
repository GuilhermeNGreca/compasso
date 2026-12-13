import { hojeIso, isoParaDataDoBanco } from '@/lib/dayjs';
import { emTransacao } from '@/lib/transacao';
import { listarAlunosAtivosDaTurma } from '@/modules/matriculas/matriculas.service';
import { ultimasDatasDeAula } from '@/modules/turmas/horarios';
import { buscarTurma } from '@/modules/turmas/turmas.service';
import * as presencasRepository from './presencas.repository';

export class ErroPresenca extends Error {}

/** Quantas aulas para trás dá para fazer (ou corrigir) a chamada. */
const AULAS_PARA_TRAS = 8;

/**
 * Confere a turma da chamada. `professorId` preenchido: só a turma em que ele dá aula.
 * Vazio: gestão da escola (qualquer turma).
 */
async function conferirTurma(escolaId: string, turmaId: string, professorId: string | null) {
  const turma = await buscarTurma(escolaId, turmaId);
  if (!turma || !turma.ativa) throw new ErroPresenca('Turma não encontrada.');
  if (professorId && turma.professorId !== professorId) {
    throw new ErroPresenca('Você não dá aula nesta turma.');
  }
  const datas = ultimasDatasDeAula(
    [...new Set(turma.horarios.map((h) => h.diaSemana))],
    hojeIso(),
    AULAS_PARA_TRAS,
  );
  return { turma, datas };
}

export type ChamadaAberta = Awaited<ReturnType<typeof abrirChamada>>;

/** Dados da chamada de uma aula: alunos ativos da turma e o que já foi marcado. */
export async function abrirChamada(
  escolaId: string,
  turmaId: string,
  professorId: string | null,
  dataPedida: string | null,
) {
  const { turma, datas } = await conferirTurma(escolaId, turmaId, professorId);
  const data = dataPedida && datas.includes(dataPedida) ? dataPedida : (datas[0] ?? null);

  const alunos = await listarAlunosAtivosDaTurma(escolaId, turmaId);
  const marcadas = data
    ? await presencasRepository.listarPresencasDoDia(escolaId, turmaId, isoParaDataDoBanco(data))
    : [];
  const situacaoDe = new Map(marcadas.map((p) => [p.alunoId, p.situacao]));

  return {
    turma: { id: turma.id, nome: turma.nome },
    datas,
    data,
    jaFeita: marcadas.length > 0,
    alunos: alunos.map((a) => ({ id: a.id, nome: a.nome, situacao: situacaoDe.get(a.id) ?? null })),
  };
}

/**
 * Grava a chamada de uma aula. A data precisa ser um dia de aula da turma, de hoje
 * para trás; os alunos precisam estar matriculados (ativos) na turma.
 * Fazer de novo a chamada do mesmo dia corrige as marcações.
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
  const { datas } = await conferirTurma(escolaId, dados.turmaId, dados.professorId);
  if (!datas.includes(dados.data)) {
    throw new ErroPresenca('Escolha um dia de aula desta turma, de hoje para trás.');
  }
  const alunos = await listarAlunosAtivosDaTurma(escolaId, dados.turmaId);
  const daTurma = new Set(alunos.map((a) => a.id));
  if (dados.marcacoes.length === 0) throw new ErroPresenca('Marque a presença dos alunos.');
  if (dados.marcacoes.some((m) => !daTurma.has(m.alunoId))) {
    throw new ErroPresenca('Há aluno que não é desta turma.');
  }
  const faltando = alunos.filter((a) => !dados.marcacoes.some((m) => m.alunoId === a.id));
  if (faltando.length > 0) {
    throw new ErroPresenca(
      `Marque presença ou falta de ${faltando.map((a) => a.nome).join(', ')}.`,
    );
  }

  const data = isoParaDataDoBanco(dados.data);
  await emTransacao(async (tx) => {
    for (const marcacao of dados.marcacoes) {
      await presencasRepository.salvarPresenca(
        {
          escolaId,
          turmaId: dados.turmaId,
          alunoId: marcacao.alunoId,
          data,
          situacao: marcacao.situacao,
          registradoPorId: dados.registradoPorId,
        },
        tx,
      );
    }
  });
  return {
    presentes: dados.marcacoes.filter((m) => m.situacao === 'PRESENTE').length,
    faltas: dados.marcacoes.filter((m) => m.situacao === 'FALTA').length,
  };
}
