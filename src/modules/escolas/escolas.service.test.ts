import { describe, expect, it } from 'vitest';
import { gerarSlug } from './escolas.service';

describe('gerarSlug', () => {
  it('tira acentos, espaços e símbolos', () => {
    expect(gerarSlug('Escola Ginga')).toBe('escola-ginga');
    expect(gerarSlug('  Ballet São João!! ')).toBe('ballet-sao-joao');
    expect(gerarSlug('Studio 360°')).toBe('studio-360');
  });
});
