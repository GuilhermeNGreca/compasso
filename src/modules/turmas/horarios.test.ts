import { describe, expect, it } from 'vitest';
import {
  datasDeAulaEntre,
  diaDaSemana,
  diasAteAProximaAula,
  ordenarPelaProximaAula,
  problemaNosHorarios,
  resumoDosHorarios,
  somarDias,
  ultimasDatasDeAula,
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

describe('datas de aula', () => {
  it('sabe o dia da semana', () => {
    expect(diaDaSemana('2026-12-12')).toBe(6); // sábado
    expect(diaDaSemana('2026-12-14')).toBe(1); // segunda
  });

  it('lista as últimas aulas, incluindo hoje quando tem aula', () => {
    // Segunda e quarta; hoje é quarta, 16/12/2026
    expect(ultimasDatasDeAula([1, 3], '2026-12-16', 4)).toEqual([
      '2026-12-16',
      '2026-12-14',
      '2026-12-09',
      '2026-12-07',
    ]);
    // Hoje é sábado e a turma é de segunda: começa pela última segunda
    expect(ultimasDatasDeAula([1], '2026-12-12', 2)).toEqual(['2026-12-07', '2026-11-30']);
    expect(ultimasDatasDeAula([], '2026-12-12', 2)).toEqual([]);
  });
});

describe('datas futuras', () => {
  it('soma dias atravessando o mês e o ano', () => {
    expect(somarDias('2026-12-30', 3)).toBe('2027-01-02');
    expect(somarDias('2026-12-12', 30)).toBe('2027-01-11');
  });

  it('lista as aulas entre duas datas', () => {
    // Terça (2) e quinta (4), de sábado 12/12 até terça 22/12
    expect(datasDeAulaEntre([2, 4], '2026-12-12', '2026-12-22')).toEqual([
      '2026-12-15',
      '2026-12-17',
      '2026-12-22',
    ]);
  });
});
