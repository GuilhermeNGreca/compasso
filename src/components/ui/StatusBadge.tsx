import { Badge } from '@mantine/core';
import type { SituacaoAluno, SituacaoCobranca } from '@/modules/financeiro/situacao';

type Situacao = SituacaoAluno | SituacaoCobranca;

// Cores do CLAUDE.md: verde = em dia/paga, vermelho = em atraso, amarelo = a vencer
const configuracao: Record<Situacao, { cor: string; texto: string }> = {
  EM_DIA: { cor: 'green', texto: 'Em dia' },
  PAGA: { cor: 'green', texto: 'Paga' },
  EM_ATRASO: { cor: 'red', texto: 'Em atraso' },
  A_VENCER: { cor: 'yellow', texto: 'A vencer' },
};

export function StatusBadge({ situacao }: { situacao: Situacao }) {
  const { cor, texto } = configuracao[situacao];
  return (
    <Badge color={cor} variant="light" radius="sm" tt="none" style={{ flexShrink: 0 }}>
      {texto}
    </Badge>
  );
}
