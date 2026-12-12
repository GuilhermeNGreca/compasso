import { describe, expect, it } from 'vitest';
import {
  centavosParaTexto,
  formatarCpf,
  formatarData,
  formatarMoeda,
  formatarTelefone,
  lerReaisEmCentavos,
} from './format';

// O Intl usa um espaço especial (não separável) depois do "R$"
const semEspacoEspecial = (texto: string) => texto.replace(/\s/g, ' ');

describe('formatarMoeda', () => {
  it('converte centavos em reais', () => {
    expect(semEspacoEspecial(formatarMoeda(12345))).toBe('R$ 123,45');
    expect(semEspacoEspecial(formatarMoeda(0))).toBe('R$ 0,00');
    expect(semEspacoEspecial(formatarMoeda(1500000))).toBe('R$ 15.000,00');
  });
});

describe('formatarData', () => {
  it('mostra data sem horário como está', () => {
    expect(formatarData('2026-03-05')).toBe('05/03/2026');
  });

  it('converte data com horário para o fuso de São Paulo', () => {
    // 02:00 em UTC ainda é dia 04 em São Paulo (UTC-3)
    expect(formatarData('2026-03-05T02:00:00Z')).toBe('04/03/2026');
    expect(formatarData(new Date('2026-03-05T15:00:00Z'))).toBe('05/03/2026');
  });
});

describe('formatarTelefone', () => {
  it('formata celular e fixo', () => {
    expect(formatarTelefone('11987654321')).toBe('(11) 98765-4321');
    expect(formatarTelefone('1134567890')).toBe('(11) 3456-7890');
  });

  it('devolve o original quando não reconhece', () => {
    expect(formatarTelefone('123')).toBe('123');
  });
});

describe('formatarCpf', () => {
  it('formata CPF com pontos e traço', () => {
    expect(formatarCpf('12345678901')).toBe('123.456.789-01');
    expect(formatarCpf('123.456.789-01')).toBe('123.456.789-01');
  });
});

describe('lerReaisEmCentavos', () => {
  it('lê os jeitos comuns de digitar dinheiro', () => {
    expect(lerReaisEmCentavos('160')).toBe(16000);
    expect(lerReaisEmCentavos('160,5')).toBe(16050);
    expect(lerReaisEmCentavos('160,50')).toBe(16050);
    expect(lerReaisEmCentavos('1.234,56')).toBe(123456);
    expect(lerReaisEmCentavos('R$ 1.234,56')).toBe(123456);
    expect(lerReaisEmCentavos('0')).toBe(0);
  });

  it('recusa o que não é valor', () => {
    expect(lerReaisEmCentavos('')).toBeNull();
    expect(lerReaisEmCentavos('abc')).toBeNull();
    expect(lerReaisEmCentavos('10,999')).toBeNull();
    expect(lerReaisEmCentavos('-5')).toBeNull();
  });

  it('volta para texto', () => {
    expect(centavosParaTexto(16050)).toBe('160,50');
  });
});
