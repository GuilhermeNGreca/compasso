// Teste de integração: precisa do banco local com o seed aplicado (pnpm db:seed).
// Prova que os dados de uma escola nunca aparecem para outra.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { buscarAluno, listarAlunos } from '@/modules/alunos/alunos.repository';
import { listarCobrancas } from '@/modules/financeiro/financeiro.repository';
import { listarTurmas } from '@/modules/turmas/turmas.repository';

let escolaA = '';
let escolaB = '';

beforeAll(async () => {
  const ginga = await prisma.escola.findUniqueOrThrow({ where: { slug: 'escola-ginga' } });
  const passoLivre = await prisma.escola.findUniqueOrThrow({
    where: { slug: 'studio-passo-livre' },
  });
  escolaA = ginga.id;
  escolaB = passoLivre.id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('isolamento entre escolas', () => {
  it('alunos: cada escola só vê os próprios', async () => {
    const alunosA = await listarAlunos(escolaA);
    const alunosB = await listarAlunos(escolaB);

    expect(alunosA.length).toBe(25);
    expect(alunosB.length).toBe(3);
    expect(alunosA.every((a) => a.escolaId === escolaA)).toBe(true);
    expect(alunosB.every((a) => a.escolaId === escolaB)).toBe(true);
  });

  it('alunos: não encontra aluno de outra escola pelo id', async () => {
    const [alunoDaB] = await listarAlunos(escolaB);
    expect(alunoDaB).toBeDefined();

    expect(await buscarAluno(escolaA, alunoDaB?.id ?? '')).toBeNull();
    expect(await buscarAluno(escolaB, alunoDaB?.id ?? '')).not.toBeNull();
  });

  it('turmas: cada escola só vê as próprias', async () => {
    const turmasA = await listarTurmas(escolaA);
    const turmasB = await listarTurmas(escolaB);

    expect(turmasA.length).toBe(5);
    expect(turmasB.length).toBe(1);
    expect(turmasB.every((t) => t.escolaId === escolaB)).toBe(true);
    expect(turmasB.flatMap((t) => t.horarios).every((h) => h.escolaId === escolaB)).toBe(true);
  });

  it('cobranças: cada escola só vê as próprias', async () => {
    const cobrancasA = await listarCobrancas(escolaA);
    const cobrancasB = await listarCobrancas(escolaB);

    expect(cobrancasA.length).toBeGreaterThan(0);
    expect(cobrancasB.length).toBe(9);
    expect(cobrancasA.every((c) => c.escolaId === escolaA)).toBe(true);
    expect(cobrancasB.every((c) => c.escolaId === escolaB)).toBe(true);
  });
});
