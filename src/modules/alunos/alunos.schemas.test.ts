import { describe, expect, it } from 'vitest';
import { dadosAlunoSchema } from './alunos.schemas';

const base = { nome: 'Fernanda Costa', dataNascimento: '', telefone: '', observacoesSaude: '' };

describe('CPF do aluno', () => {
  it('é opcional', () => {
    expect(dadosAlunoSchema.parse({ ...base, cpf: '' }).cpf).toBeNull();
  });

  it('guarda só os números', () => {
    expect(dadosAlunoSchema.parse({ ...base, cpf: '529.982.247-25' }).cpf).toBe('52998224725');
  });

  it('precisa ter 11 números', () => {
    expect(dadosAlunoSchema.safeParse({ ...base, cpf: '123.456' }).success).toBe(false);
  });
});
