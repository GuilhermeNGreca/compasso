import { describe, expect, it } from 'vitest';
import { calcularIdade } from './idade';

describe('calcularIdade', () => {
  it('conta anos completos', () => {
    expect(calcularIdade('2008-12-12', '2026-12-12')).toBe(18);
    expect(calcularIdade('2008-12-13', '2026-12-12')).toBe(17);
    expect(calcularIdade('2018-04-12', '2026-12-12')).toBe(8);
  });
});
