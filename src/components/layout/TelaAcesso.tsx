import { Paper, Text, Title } from '@mantine/core';
import type { ReactNode } from 'react';
import { Marca } from '@/components/ui/Marca';
import classes from './TelaAcesso.module.css';

type TelaAcessoProps = {
  titulo: string;
  descricao: string;
  children: ReactNode;
  rodape?: ReactNode;
};

/** Moldura das telas de login e cadastro: marca no topo e formulário centralizado. */
export function TelaAcesso({ titulo, descricao, children, rodape }: TelaAcessoProps) {
  return (
    <div className={classes.pagina}>
      <div className={classes.marca}>
        <Marca />
      </div>
      <Paper withBorder p="xl" className={classes.cartao}>
        <Title order={2}>{titulo}</Title>
        <Text c="dimmed" size="sm" mt={4} mb="lg">
          {descricao}
        </Text>
        {children}
      </Paper>
      {rodape && <div className={classes.rodape}>{rodape}</div>}
    </div>
  );
}
