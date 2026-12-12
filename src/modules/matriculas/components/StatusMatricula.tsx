import { Badge } from '@mantine/core';

const STATUS = {
  ATIVA: { cor: 'green', texto: 'Ativa' },
  TRANCADA: { cor: 'yellow', texto: 'Trancada' },
  CANCELADA: { cor: 'gray', texto: 'Cancelada' },
} as const;

export function StatusMatricula({ status }: { status: keyof typeof STATUS }) {
  return (
    <Badge color={STATUS[status].cor} variant="light" tt="none" style={{ flexShrink: 0 }}>
      {STATUS[status].texto}
    </Badge>
  );
}
