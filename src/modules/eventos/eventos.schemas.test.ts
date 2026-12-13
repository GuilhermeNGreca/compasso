import { describe, expect, it } from 'vitest';
import { eventoSchema } from './eventos.schemas';

const base = {
  nome: 'Workshop de Jazz',
  data: '2027-01-02',
  hora: '15:00',
  local: '',
  descricao: '',
  valorCentavos: '',
  vencimento: '',
};

describe('eventoSchema', () => {
  it('evento sem valor é gratuito e não precisa de vencimento', () => {
    const r = eventoSchema.parse(base);
    expect(r.valorCentavos).toBe(0);
    expect(r.vencimento).toBeNull();
    expect(r.local).toBeNull();
  });

  it('evento pago guarda o valor em centavos', () => {
    const r = eventoSchema.parse({ ...base, valorCentavos: '80,00', vencimento: '2026-12-23' });
    expect(r.valorCentavos).toBe(8000);
    expect(r.vencimento).toBe('2026-12-23');
  });

  it('evento pago sem vencimento é recusado', () => {
    const r = eventoSchema.safeParse({ ...base, valorCentavos: '80,00' });
    expect(r.success).toBe(false);
  });

  it('valor escrito errado é recusado', () => {
    expect(eventoSchema.safeParse({ ...base, valorCentavos: 'oitenta' }).success).toBe(false);
  });
});
