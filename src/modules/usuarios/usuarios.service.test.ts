// Teste de integração: precisa do banco local com o seed aplicado (pnpm db:seed).
// Confere as regras de login: quem entra em qual área e quem fica bloqueado.

import { afterAll, describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { listarAcessos, MENSAGEM_ACESSO_INATIVO } from './usuarios.service';

async function acessosDe(email: string) {
  const usuario = await prisma.usuario.findUniqueOrThrow({ where: { email } });
  return listarAcessos(usuario);
}

afterAll(async () => {
  await prisma.$disconnect();
});

describe('listarAcessos', () => {
  it('sócia que também é professora tem duas áreas', async () => {
    const { acessos } = await acessosDe('marina@escolaginga.com.br');
    expect(acessos.map((a) => a.area).sort()).toEqual(['painel', 'professor']);
  });

  it('dono só tem o painel', async () => {
    const { acessos } = await acessosDe('rafael@escolaginga.com.br');
    expect(acessos.map((a) => a.area)).toEqual(['painel']);
  });

  it('professora independente só tem a área do professor', async () => {
    const { acessos } = await acessosDe('bianca@escolaginga.com.br');
    expect(acessos.map((a) => a.area)).toEqual(['professor']);
  });

  it('responsável com filho matriculado entra no portal (e só nele)', async () => {
    const { acessos } = await acessosDe('patricia@exemplo.com');
    expect(acessos.map((a) => a.area)).toEqual(['portal']);
  });

  it('aluna com matrícula cancelada fica bloqueada', async () => {
    const { acessos, motivoBloqueio } = await acessosDe('sofia@exemplo.com');
    expect(acessos).toEqual([]);
    expect(motivoBloqueio).toBe(MENSAGEM_ACESSO_INATIVO);
  });

  it('admin da plataforma tem a área admin', async () => {
    const { acessos } = await acessosDe('admin@compasso.dev');
    expect(acessos).toEqual([{ area: 'admin', escolaId: null, escolaNome: null }]);
  });
});
