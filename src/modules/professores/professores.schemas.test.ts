import { describe, expect, it } from 'vitest';
import { tipoProfessorSchema } from './professores.schemas';

const base = { professorId: '8e240c4d-6b6d-421b-b2f4-8c863a084b2b', tipo: 'INDEPENDENTE' };

describe('tipoProfessorSchema', () => {
  it('aceita o percentual como a tela envia ("80%")', () => {
    const r = tipoProfessorSchema.parse({ ...base, percentualProfessor: '80%', carteiraAsaas: '' });
    expect(r.percentualProfessor).toBe(80);
    expect(r.carteiraAsaas).toBeNull();
  });

  it('carteira Asaas precisa ser o código (UUID) da conta', () => {
    const ruim = { ...base, percentualProfessor: '80', carteiraAsaas: 'abc' };
    expect(tipoProfessorSchema.safeParse(ruim).success).toBe(false);
    const boa = { ...ruim, carteiraAsaas: '0d6a5c3e-8f1b-4c2a-9e7d-1234567890ab' };
    expect(tipoProfessorSchema.parse(boa).carteiraAsaas).toBe(boa.carteiraAsaas);
  });

  it('percentual acima de 100 é recusado', () => {
    expect(
      tipoProfessorSchema.safeParse({ ...base, percentualProfessor: '120%', carteiraAsaas: '' })
        .success,
    ).toBe(false);
  });
});
