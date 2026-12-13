import { dayjs, FUSO_HORARIO } from '@/lib/dayjs';
import { emTransacao } from '@/lib/transacao';
import * as professoresService from '@/modules/professores/professores.service';
import {
  NOMES_DIAS,
  ordenarPelaProximaAula,
  ordenarPelaSemana,
  problemaNosHorarios,
} from './horarios';
import * as turmasRepository from './turmas.repository';
import type { DadosTurmaForm } from './turmas.schemas';

export type AulaPortal = {
  id: string;
  turma: string;
  alunos: string[];
  dia: string;
  horaInicio: string;
  horaFim: string;
  diaSemana: number;
};

/**
 * Horários das turmas dos alunos, começando pela próxima aula.
 * `alunos` diz quem de cada família faz cada aula.
 */
export async function listarAulasDosAlunos(
  escolaId: string,
  alunos: { nome: string; turmaIds: string[] }[],
): Promise<AulaPortal[]> {
  const turmaIds = [...new Set(alunos.flatMap((a) => a.turmaIds))];
  if (turmaIds.length === 0) return [];

  const horarios = await turmasRepository.listarHorariosDasTurmas(escolaId, turmaIds);
  const agora = dayjs().tz(FUSO_HORARIO);
  const ordenados = ordenarPelaProximaAula(horarios, {
    diaSemana: agora.day(),
    hora: agora.format('HH:mm'),
  });

  return ordenados.map((horario) => ({
    id: horario.id,
    turma: horario.turma.nome,
    alunos: alunos.filter((a) => a.turmaIds.includes(horario.turmaId)).map((a) => a.nome),
    dia: NOMES_DIAS[horario.diaSemana] ?? '',
    diaSemana: horario.diaSemana,
    horaInicio: horario.horaInicio,
    horaFim: horario.horaFim,
  }));
}

export class ErroTurmas extends Error {}

export function listarModalidadesComNiveis(escolaId: string) {
  return turmasRepository.listarModalidadesComNiveis(escolaId);
}

export function criarModalidade(
  escolaId: string,
  dados: { nome: string; descricao: string | null },
) {
  return turmasRepository.criarModalidade(escolaId, dados);
}

export async function atualizarModalidade(
  escolaId: string,
  modalidadeId: string,
  dados: { nome: string; descricao: string | null },
) {
  const alteradas = await turmasRepository.atualizarModalidade(escolaId, modalidadeId, dados);
  if (alteradas === 0) throw new ErroTurmas('Modalidade não encontrada.');
}

export async function criarNivel(
  escolaId: string,
  modalidadeId: string,
  dados: { nome: string; ordem: number },
) {
  // A modalidade precisa ser desta escola
  const modalidade = await turmasRepository.buscarModalidade(escolaId, modalidadeId);
  if (!modalidade) throw new ErroTurmas('Modalidade não encontrada.');
  await turmasRepository.criarNivel(escolaId, modalidadeId, dados);
}

export async function atualizarNivel(
  escolaId: string,
  nivelId: string,
  dados: { nome: string; ordem: number },
) {
  const alterados = await turmasRepository.atualizarNivel(escolaId, nivelId, dados);
  if (alterados === 0) throw new ErroTurmas('Nível não encontrado.');
}

export type TurmaResumo = {
  id: string;
  nome: string;
  modalidadeId: string;
  modalidade: string;
  nivelId: string | null;
  nivel: string | null;
  professorId: string | null;
  professor: string | null;
  professorDonoId: string | null;
  /** Nome do professor independente dono do dinheiro, ou null quando é da escola */
  donoDoDinheiro: string | null;
  capacidade: number;
  ocupadas: number;
  idadeMin: number | null;
  idadeMax: number | null;
  ativa: boolean;
  horarios: { diaSemana: number; horaInicio: string; horaFim: string }[];
};

type TurmaDoBanco = NonNullable<Awaited<ReturnType<typeof turmasRepository.buscarTurmaDetalhada>>>;

function paraResumo(turma: TurmaDoBanco): TurmaResumo {
  return {
    id: turma.id,
    nome: turma.nome,
    modalidadeId: turma.modalidadeId,
    modalidade: turma.modalidade.nome,
    nivelId: turma.nivelId,
    nivel: turma.nivel?.nome ?? null,
    professorId: turma.professorId,
    professor: turma.professor?.nome ?? null,
    professorDonoId: turma.professorDonoId,
    donoDoDinheiro: turma.professorDono?.nome ?? null,
    capacidade: turma.capacidade,
    ocupadas: turma._count.matriculas,
    idadeMin: turma.idadeMin,
    idadeMax: turma.idadeMax,
    ativa: turma.ativa,
    horarios: ordenarPelaSemana(
      turma.horarios.map((h) => ({
        diaSemana: h.diaSemana,
        horaInicio: h.horaInicio,
        horaFim: h.horaFim,
      })),
    ),
  };
}

export async function listarTurmasDaEscola(escolaId: string) {
  const turmas = await turmasRepository.listarTurmasDetalhadas(escolaId);
  return turmas.map(paraResumo);
}

export async function buscarTurma(escolaId: string, turmaId: string) {
  const turma = await turmasRepository.buscarTurmaDetalhada(escolaId, turmaId);
  return turma ? paraResumo(turma) : null;
}

/**
 * Confere os dados da turma contra o banco e devolve o que será gravado.
 * - Nível precisa ser da modalidade escolhida.
 * - Dono do dinheiro: vazio = escola; senão, um professor independente ativo.
 *   Turma de independente é dada por ele mesmo.
 */
async function prepararTurma(escolaId: string, dados: DadosTurmaForm) {
  const problema = problemaNosHorarios(dados.horarios);
  if (problema) throw new ErroTurmas(problema);

  const modalidade = await turmasRepository.buscarModalidade(escolaId, dados.modalidadeId);
  if (!modalidade) throw new ErroTurmas('Modalidade não encontrada.');

  if (dados.nivelId) {
    const nivel = await turmasRepository.buscarNivel(escolaId, dados.nivelId);
    if (!nivel || nivel.modalidadeId !== dados.modalidadeId) {
      throw new ErroTurmas('O nível escolhido não é desta modalidade.');
    }
  }

  let professorId = dados.professorId;
  if (dados.professorDonoId) {
    const dono = await professoresService.buscarProfessor(escolaId, dados.professorDonoId);
    if (!dono || !dono.ativo || dono.tipo !== 'INDEPENDENTE') {
      throw new ErroTurmas('O dono do dinheiro precisa ser um professor independente ativo.');
    }
    professorId = dono.id;
  } else if (professorId) {
    const professor = await professoresService.buscarProfessor(escolaId, professorId);
    if (!professor || !professor.ativo) throw new ErroTurmas('Professor não encontrado.');
  }

  return {
    dados: {
      nome: dados.nome,
      modalidadeId: dados.modalidadeId,
      nivelId: dados.nivelId,
      professorId,
      professorDonoId: dados.professorDonoId,
      capacidade: dados.capacidade,
      idadeMin: dados.idadeMin,
      idadeMax: dados.idadeMax,
    },
    horarios: dados.horarios,
  };
}

export async function criarTurma(escolaId: string, dados: DadosTurmaForm) {
  const { dados: turma, horarios } = await prepararTurma(escolaId, dados);
  return emTransacao((tx) => turmasRepository.criarTurma(escolaId, turma, horarios, tx));
}

export async function atualizarTurma(escolaId: string, turmaId: string, dados: DadosTurmaForm) {
  const atual = await turmasRepository.buscarTurmaDetalhada(escolaId, turmaId);
  if (!atual) throw new ErroTurmas('Turma não encontrada.');
  const { dados: turma, horarios } = await prepararTurma(escolaId, dados);

  const ocupadas = atual._count.matriculas;
  if (turma.capacidade < ocupadas) {
    throw new ErroTurmas(
      `A turma tem ${ocupadas} matrícula(s) ativa(s). A capacidade não pode ser menor que isso.`,
    );
  }
  // As mensalidades herdam o dono do dinheiro da turma: com alunos ativos, ele não pode mudar
  if (ocupadas > 0 && turma.professorDonoId !== atual.professorDonoId) {
    throw new ErroTurmas(
      'Esta turma tem matrículas ativas, então o dono do dinheiro não pode mudar.',
    );
  }

  await emTransacao((tx) =>
    turmasRepository.atualizarTurma(escolaId, turmaId, turma, horarios, tx),
  );
}

/** Turma nunca é apagada: fica arquivada (some das listas de matrícula). */
export async function arquivarTurma(escolaId: string, turmaId: string) {
  const ativas = await turmasRepository.contarMatriculasAtivasDaTurma(escolaId, turmaId);
  if (ativas > 0) {
    throw new ErroTurmas(
      `A turma tem ${ativas} matrícula(s) ativa(s). Troque os alunos de turma ou encerre as matrículas antes de arquivar.`,
    );
  }
  const alteradas = await turmasRepository.atualizarAtivaTurma(escolaId, turmaId, false);
  if (alteradas === 0) throw new ErroTurmas('Turma não encontrada.');
}

export async function reativarTurma(escolaId: string, turmaId: string) {
  const alteradas = await turmasRepository.atualizarAtivaTurma(escolaId, turmaId, true);
  if (alteradas === 0) throw new ErroTurmas('Turma não encontrada.');
}

/** Turmas ativas em que o professor dá aula. */
export async function listarTurmasDoProfessor(escolaId: string, professorId: string) {
  const turmas = await listarTurmasDaEscola(escolaId);
  return turmas.filter((t) => t.ativa && t.professorId === professorId);
}
