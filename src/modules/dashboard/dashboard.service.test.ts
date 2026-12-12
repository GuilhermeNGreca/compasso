// Teste de integração: precisa do banco local com o seed aplicado (pnpm db:seed).
// Os números esperados foram calculados à mão a partir do prisma/seed.ts.

import { afterAll, describe, expect, it } from 'vitest';
import { dayjs, FUSO_HORARIO } from '@/lib/dayjs';
import { prisma } from '@/lib/prisma';
import { obterIndicadores } from './dashboard.service';

// O seed foi montado para o dia 12/12/2026
const AGORA_DO_SEED = dayjs.tz('2026-12-12 12:00', FUSO_HORARIO);

afterAll(async () => {
  await prisma.$disconnect();
});

describe('obterIndicadores', () => {
  it('bate com o seed da Escola Ginga', async () => {
    const escola = await prisma.escola.findUniqueOrThrow({ where: { slug: 'escola-ginga' } });
    const dados = await obterIndicadores(escola.id, AGORA_DO_SEED);

    expect(dados.alunosAtivos).toBe(23); // 25 menos 1 trancada e 1 cancelada
    expect(dados.recebidoNoMesCentavos).toBe(186000); // 9 mensalidades pagas em dezembro
    expect(dados.emAtrasoCentavos).toBe(132000); // Davi, Miguel (2), Manuela, Gabriela, Bruno (2)
    expect(dados.novosLeads).toBe(5);
  });

  it('não mistura com o Studio Passo Livre', async () => {
    const escola = await prisma.escola.findUniqueOrThrow({ where: { slug: 'studio-passo-livre' } });
    const dados = await obterIndicadores(escola.id, AGORA_DO_SEED);

    expect(dados.alunosAtivos).toBe(3);
    expect(dados.recebidoNoMesCentavos).toBe(45000);
    expect(dados.emAtrasoCentavos).toBe(0);
    expect(dados.novosLeads).toBe(0);
  });
});
