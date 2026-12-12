// Regras de situação das mensalidades (sem acesso ao banco: fáceis de testar).

export type SituacaoCobranca = 'PAGA' | 'EM_ATRASO' | 'A_VENCER';
export type SituacaoAluno = 'EM_DIA' | 'EM_ATRASO' | 'A_VENCER';

type CobrancaParaSituacao = {
  status: 'PENDENTE' | 'PAGA' | 'ATRASADA' | 'CANCELADA';
  /** Vencimento no formato "2026-12-10" */
  vencimento: string;
};

/** Uma cobrança pendente que já venceu conta como atrasada, mesmo antes do status mudar. */
export function situacaoDaCobranca(cobranca: CobrancaParaSituacao, hoje: string): SituacaoCobranca {
  if (cobranca.status === 'PAGA') return 'PAGA';
  if (cobranca.status === 'ATRASADA' || cobranca.vencimento < hoje) return 'EM_ATRASO';
  return 'A_VENCER';
}

/**
 * Situação do aluno a partir das cobranças em aberto:
 * alguma atrasada → em atraso; alguma a vencer → a vencer; nenhuma → em dia.
 */
export function situacaoDoAluno(
  cobrancasEmAberto: CobrancaParaSituacao[],
  hoje: string,
): SituacaoAluno {
  const situacoes = cobrancasEmAberto.map((c) => situacaoDaCobranca(c, hoje));
  if (situacoes.includes('EM_ATRASO')) return 'EM_ATRASO';
  if (situacoes.includes('A_VENCER')) return 'A_VENCER';
  return 'EM_DIA';
}
