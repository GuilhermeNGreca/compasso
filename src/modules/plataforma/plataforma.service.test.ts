import { describe, expect, it } from 'vitest';
import { validarNovoLimite } from './plataforma.service';

describe('validarNovoLimite', () => {
  it('aceita limite igual ou maior que o usado', () => {
    expect(validarNovoLimite(3, 3)).toBeNull();
    expect(validarNovoLimite(5, 1)).toBeNull();
    expect(validarNovoLimite(0, 0)).toBeNull();
  });

  it('recusa limite menor que o número de independentes ativos', () => {
    expect(validarNovoLimite(1, 2)).toContain('já tem 2');
  });
});
