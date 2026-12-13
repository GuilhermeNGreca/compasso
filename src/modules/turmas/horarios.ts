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

export type HorarioAula = { diaSemana: number; horaInicio: string; horaFim: string };

/**
 * Confere os horários de uma turma: o fim depois do início e nenhum horário
 * sobreposto no mesmo dia. Devolve a mensagem de erro, ou null se estiver tudo certo.
 */
export function problemaNosHorarios(horarios: HorarioAula[]): string | null {
  if (horarios.length === 0) return 'Adicione pelo menos um horário.';
  for (const h of horarios) {
    if (h.horaFim <= h.horaInicio) {
      return `Em ${NOMES_DIAS[h.diaSemana]}, o fim da aula precisa ser depois do início.`;
    }
  }
  for (const [i, a] of horarios.entries()) {
    for (const b of horarios.slice(i + 1)) {
      const sobrepoe =
        a.diaSemana === b.diaSemana && a.horaInicio < b.horaFim && b.horaInicio < a.horaFim;
      if (sobrepoe) return `Há dois horários que se sobrepõem em ${NOMES_DIAS[a.diaSemana]}.`;
    }
  }
  return null;
}

/** Ordena os horários da semana: domingo primeiro, depois pela hora de início. */
export function ordenarPelaSemana<T extends HorarioAula>(horarios: T[]): T[] {
  return [...horarios].sort(
    (a, b) => a.diaSemana - b.diaSemana || a.horaInicio.localeCompare(b.horaInicio),
  );
}

/** Resume a grade em linhas curtas, juntando dias com o mesmo horário: "Seg e Qua, 18:00 às 19:00". */
export function resumoDosHorarios(horarios: HorarioAula[]): string[] {
  const grupos = new Map<string, number[]>();
  for (const h of ordenarPelaSemana(horarios)) {
    const faixa = `${h.horaInicio} às ${h.horaFim}`;
    grupos.set(faixa, [...(grupos.get(faixa) ?? []), h.diaSemana]);
  }
  return [...grupos].map(([faixa, dias]) => {
    const nomes = dias.map((d) => (NOMES_DIAS[d] ?? '').slice(0, 3));
    const juntos =
      nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}` : nomes[0];
    return `${juntos}, ${faixa}`;
  });
}

/** Dia da semana de uma data "2026-12-12" (0 = domingo ... 6 = sábado). */
export function diaDaSemana(data: string): number {
  return new Date(`${data}T12:00:00Z`).getUTCDay();
}

/**
 * As últimas datas em que a turma teve aula (de hoje para trás), para escolher a chamada.
 * `diasSemana` são os dias de aula da turma.
 */
export function ultimasDatasDeAula(diasSemana: number[], hoje: string, quantidade: number) {
  const datas: string[] = [];
  const dia = new Date(`${hoje}T12:00:00Z`);
  for (let i = 0; i < 7 * quantidade && datas.length < quantidade; i++) {
    if (diasSemana.includes(dia.getUTCDay())) datas.push(dia.toISOString().slice(0, 10));
    dia.setUTCDate(dia.getUTCDate() - 1);
  }
  return datas;
}

/** Soma dias a uma data "2026-12-12". */
export function somarDias(data: string, dias: number): string {
  const d = new Date(`${data}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

/** Datas de aula de `inicio` até `fim` (inclusive), nos dias da semana da turma. */
export function datasDeAulaEntre(diasSemana: number[], inicio: string, fim: string) {
  const datas: string[] = [];
  for (let d = inicio; d <= fim; d = somarDias(d, 1)) {
    if (diasSemana.includes(diaDaSemana(d))) datas.push(d);
  }
  return datas;
}
