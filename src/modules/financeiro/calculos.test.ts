import { describe, expect, it } from 'vitest';
import {
  calcularEncargos,
  cobraNoMes,
  dividirValor,
  nomeDoMes,
  somarMeses,
  vencimentoNoMes,
} from './calculos';

describe('meses', () => {
  it('soma meses virando o ano', () => {
    expect(somarMeses('2026-12', 1)).toBe('2027-01');
    expect(somarMeses('2027-01', -1)).toBe('2026-12');
    expect(somarMeses('2026-03', 12)).toBe('2027-03');
  });

  it('dá nome ao mês', () => {
    expect(nomeDoMes('2026-12')).toBe('dezembro de 2026');
  });
});

describe('cobraNoMes', () => {
  it('mensal cobra todo mês a partir do início, inclusive o primeiro', () => {
    expect(cobraNoMes('MENSAL', '2026-12-20', '2026-11')).toBe(false);
    expect(cobraNoMes('MENSAL', '2026-12-20', '2026-12')).toBe(true);
    expect(cobraNoMes('MENSAL', '2026-12-20', '2027-01')).toBe(true);
  });

  it('trimestral cobra a cada 3 meses', () => {
    expect(cobraNoMes('TRIMESTRAL', '2026-10-01', '2026-10')).toBe(true);
    expect(cobraNoMes('TRIMESTRAL', '2026-10-01', '2026-11')).toBe(false);
    expect(cobraNoMes('TRIMESTRAL', '2026-10-01', '2027-01')).toBe(true);
  });
});

describe('vencimentoNoMes', () => {
  it('usa o dia escolhido', () => {
    expect(vencimentoNoMes('2027-01', 10, '2026-12-20')).toBe('2027-01-10');
  });

  it('no primeiro mês, se o dia já passou, vence no dia do início (sem proporcional)', () => {
    expect(vencimentoNoMes('2026-12', 10, '2026-12-20')).toBe('2026-12-20');
    expect(vencimentoNoMes('2026-12', 25, '2026-12-20')).toBe('2026-12-25');
  });
});

describe('calcularEncargos', () => {
  const regras = { multaAtiva: true, multaPercentual: 2, jurosAtivo: true, jurosPercentualMes: 1 };

  it('não cobra nada até o vencimento', () => {
    expect(calcularEncargos(20000, '2026-12-10', '2026-12-10', regras)).toEqual({
      multaCentavos: 0,
      jurosCentavos: 0,
      diasDeAtraso: 0,
    });
  });

  it('multa de 2% e juros de 1% ao mês por dia de atraso', () => {
    // 30 dias de atraso: multa 400, juros 200
    expect(calcularEncargos(20000, '2026-11-10', '2026-12-10', regras)).toEqual({
      multaCentavos: 400,
      jurosCentavos: 200,
      diasDeAtraso: 30,
    });
    // 15 dias: juros pela metade do mês
    expect(calcularEncargos(20000, '2026-11-25', '2026-12-10', regras).jurosCentavos).toBe(100);
  });

  it('sem cobrança quando as opções estão desligadas', () => {
    const desligadas = { ...regras, multaAtiva: false, jurosAtivo: false };
    const r = calcularEncargos(20000, '2026-11-10', '2026-12-10', desligadas);
    expect(r.multaCentavos + r.jurosCentavos).toBe(0);
    expect(r.diasDeAtraso).toBe(30);
  });
});

describe('dividirValor', () => {
  it('professor fica com o percentual e a escola com o resto', () => {
    expect(dividirValor(20000, 80)).toEqual({ professorCentavos: 16000, escolaCentavos: 4000 });
    expect(dividirValor(20000, 0)).toEqual({ professorCentavos: 0, escolaCentavos: 20000 });
  });

  it('arredonda sem perder centavos', () => {
    const { professorCentavos, escolaCentavos } = dividirValor(999, 33);
    expect(professorCentavos).toBe(329);
    expect(professorCentavos + escolaCentavos).toBe(999);
  });
});
