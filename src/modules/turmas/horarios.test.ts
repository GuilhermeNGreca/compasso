import { describe, expect, it } from 'vitest';
import {
  diasAteAProximaAula,
  ordenarPelaProximaAula,
  problemaNosHorarios,
  resumoDosHorarios,
} from './horarios';

// Sábado, 12/12/2026, 09:00
const AGORA = { diaSemana: 6, hora: '09:00' };

describe('diasAteAProximaAula', () => {
  it('aula de hoje que ainda não começou é hoje', () => {
    expect(diasAteAProximaAula({ diaSemana: 6, horaInicio: '10:00' }, AGORA)).toBe(0);
  });

  it('aula de hoje que já começou fica para a semana que vem', () => {
    expect(diasAteAProximaAula({ diaSemana: 6, horaInicio: '08:00' }, AGORA)).toBe(7);
  });

  it('segunda-feira está a 2 dias do sábado', () => {
    expect(diasAteAProximaAula({ diaSemana: 1, horaInicio: '18:00' }, AGORA)).toBe(2);
  });
});

describe('ordenarPelaProximaAula', () => {
  it('coloca a próxima aula primeiro', () => {
    const ordenados = ordenarPelaProximaAula(
      [
        { diaSemana: 3, horaInicio: '18:00' },
        { diaSemana: 1, horaInicio: '18:00' },
        { diaSemana: 6, horaInicio: '10:00' },
      ],
      AGORA,
    );
    expect(ordenados.map((h) => h.diaSemana)).toEqual([6, 1, 3]);
  });
});

describe('problemaNosHorarios', () => {
  it('aceita horários válidos, inclusive um colado no outro', () => {
    expect(
      problemaNosHorarios([
        { diaSemana: 1, horaInicio: '18:00', horaFim: '19:00' },
        { diaSemana: 1, horaInicio: '19:00', horaFim: '20:00' },
        { diaSemana: 3, horaInicio: '18:00', horaFim: '19:00' },
      ]),
    ).toBeNull();
  });

  it('recusa lista vazia, fim antes do início e sobreposição', () => {
    expect(problemaNosHorarios([])).toContain('pelo menos um');
    expect(
      problemaNosHorarios([{ diaSemana: 2, horaInicio: '19:00', horaFim: '18:00' }]),
    ).toContain('Terça');
    expect(
      problemaNosHorarios([
        { diaSemana: 4, horaInicio: '18:00', horaFim: '19:30' },
        { diaSemana: 4, horaInicio: '19:00', horaFim: '20:00' },
      ]),
    ).toContain('sobrepõem em Quinta');
  });
});

describe('resumoDosHorarios', () => {
  it('junta os dias com o mesmo horário', () => {
    expect(
      resumoDosHorarios([
        { diaSemana: 3, horaInicio: '18:00', horaFim: '19:00' },
        { diaSemana: 1, horaInicio: '18:00', horaFim: '19:00' },
        { diaSemana: 6, horaInicio: '10:00', horaFim: '11:30' },
      ]),
    ).toEqual(['Seg e Qua, 18:00 às 19:00', 'Sáb, 10:00 às 11:30']);
  });
});
