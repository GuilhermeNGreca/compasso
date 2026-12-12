import { describe, expect, it } from 'vitest';
import { gerarSenhaProvisoria } from './senha-provisoria';

describe('gerarSenhaProvisoria', () => {
  it('tem 10 caracteres e passa no mínimo de 8 do login', () => {
    expect(gerarSenhaProvisoria()).toHaveLength(10);
  });

  it('não usa caracteres que se confundem', () => {
    for (let i = 0; i < 50; i += 1) {
      expect(gerarSenhaProvisoria()).not.toMatch(/[0O1lI]/);
    }
  });

  it('gera senhas diferentes', () => {
    expect(gerarSenhaProvisoria()).not.toBe(gerarSenhaProvisoria());
  });
});
