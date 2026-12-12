import { Paper, Text } from '@mantine/core';
import type { ReactNode } from 'react';
import classes from './StatCard.module.css';

type StatCardProps = {
  titulo: string;
  valor: string;
  icone: ReactNode;
  detalhe?: string;
  cor?: 'violeta' | 'green' | 'red' | 'yellow';
};

export function StatCard({ titulo, valor, icone, detalhe, cor = 'violeta' }: StatCardProps) {
  return (
    <Paper withBorder p="md" className={classes.cartao}>
      <div className={classes.topo}>
        <Text size="sm" c="dimmed" fw={500}>
          {titulo}
        </Text>
        <span className={classes.icone} style={{ color: `var(--mantine-color-${cor}-6)` }}>
          {icone}
        </span>
      </div>
      <Text className={classes.valor}>{valor}</Text>
      {detalhe && (
        <Text size="xs" c="dimmed">
          {detalhe}
        </Text>
      )}
    </Paper>
  );
}
