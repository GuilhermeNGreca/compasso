// Funções de horário das aulas (sem acesso ao banco: fáceis de testar).

export const NOMES_DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

type Horario = { diaSemana: number; horaInicio: string };

/**
 * Quantos dias faltam para a próxima aula desse horário.
 * Se a aula é hoje mas já começou, a próxima é daqui a 7 dias.
 */
export function diasAteAProximaAula(horario: Horario, agora: { diaSemana: number; hora: string }) {
  const dias = (horario.diaSemana - agora.diaSemana + 7) % 7;
  if (dias === 0 && horario.horaInicio <= agora.hora) return 7;
  return dias;
}

/** Ordena os horários começando pela próxima aula. */
export function ordenarPelaProximaAula<T extends Horario>(
  horarios: T[],
  agora: { diaSemana: number; hora: string },
): T[] {
  return [...horarios].sort((a, b) => {
    const diferenca = diasAteAProximaAula(a, agora) - diasAteAProximaAula(b, agora);
    return diferenca !== 0 ? diferenca : a.horaInicio.localeCompare(b.horaInicio);
  });
}
