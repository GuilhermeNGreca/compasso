import { describe, expect, it } from 'vitest';
import { diasAteAProximaAula, ordenarPelaProximaAula } from './horarios';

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
