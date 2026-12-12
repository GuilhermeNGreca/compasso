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
