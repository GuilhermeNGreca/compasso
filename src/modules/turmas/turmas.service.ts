import { dayjs, FUSO_HORARIO } from '@/lib/dayjs';
import { NOMES_DIAS, ordenarPelaProximaAula } from './horarios';
import * as turmasRepository from './turmas.repository';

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
