import { Badge } from '@mantine/core';
import type { StatusMensalidade } from '@/lib/dados-ficticios';

const configuracao: Record<StatusMensalidade, { cor: string; texto: string }> = {
  EM_DIA: { cor: 'green', texto: 'Em dia' },
  EM_ATRASO: { cor: 'red', texto: 'Em atraso' },
  A_VENCER: { cor: 'yellow', texto: 'A vencer' },
};

export function StatusBadge({ status }: { status: StatusMensalidade }) {
  const { cor, texto } = configuracao[status];
  return (
    <Badge color={cor} variant="light" radius="sm" tt="none" style={{ flexShrink: 0 }}>
      {texto}
    </Badge>
  );
}
