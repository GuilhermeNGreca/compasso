import { describe, expect, it } from 'vitest';
import { situacaoDaCobranca, situacaoDoAluno } from './situacao';

const HOJE = '2026-12-12';

describe('situacaoDaCobranca', () => {
  it('paga continua paga', () => {
    expect(situacaoDaCobranca({ status: 'PAGA', vencimento: '2026-11-10' }, HOJE)).toBe('PAGA');
  });

  it('pendente que já venceu está em atraso', () => {
    expect(situacaoDaCobranca({ status: 'PENDENTE', vencimento: '2026-12-11' }, HOJE)).toBe(
      'EM_ATRASO',
    );
  });

  it('pendente que vence hoje ou depois está a vencer', () => {
    expect(situacaoDaCobranca({ status: 'PENDENTE', vencimento: '2026-12-12' }, HOJE)).toBe(
      'A_VENCER',
    );
    expect(situacaoDaCobranca({ status: 'PENDENTE', vencimento: '2026-12-20' }, HOJE)).toBe(
      'A_VENCER',
    );
  });

  it('marcada como atrasada está em atraso', () => {
    expect(situacaoDaCobranca({ status: 'ATRASADA', vencimento: '2026-12-01' }, HOJE)).toBe(
      'EM_ATRASO',
    );
  });
});

describe('situacaoDoAluno', () => {
  it('sem nada em aberto está em dia', () => {
    expect(situacaoDoAluno([], HOJE)).toBe('EM_DIA');
  });

  it('atraso tem prioridade sobre a vencer', () => {
    expect(
      situacaoDoAluno(
        [
          { status: 'PENDENTE', vencimento: '2026-12-20' },
          { status: 'ATRASADA', vencimento: '2026-11-05' },
        ],
        HOJE,
      ),
    ).toBe('EM_ATRASO');
  });

  it('só com cobrança futura está a vencer', () => {
    expect(situacaoDoAluno([{ status: 'PENDENTE', vencimento: '2026-12-15' }], HOJE)).toBe(
      'A_VENCER',
    );
  });
});
