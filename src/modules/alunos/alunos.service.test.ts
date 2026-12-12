// Teste de integração: precisa do banco local com o seed aplicado (pnpm db:seed).

import { afterAll, describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { listarAlunosDoUsuario } from './alunos.service';

afterAll(async () => {
  await prisma.$disconnect();
});

async function alunosDe(email: string) {
  const usuario = await prisma.usuario.findUniqueOrThrow({ where: { email } });
  const escola = await prisma.escola.findUniqueOrThrow({ where: { slug: 'escola-ginga' } });
  return listarAlunosDoUsuario(escola.id, usuario.id);
}

describe('listarAlunosDoUsuario', () => {
  it('responsável vê só os próprios filhos', async () => {
    const alunos = await alunosDe('patricia@exemplo.com');
    expect(alunos.map((a) => a.nome)).toEqual(['Ana Beatriz Almeida', 'Davi Almeida']);
  });

  it('aluno adulto vê só a si mesmo', async () => {
    const alunos = await alunosDe('lucas@exemplo.com');
    expect(alunos.map((a) => a.nome)).toEqual(['Lucas Ferreira']);
  });
});
