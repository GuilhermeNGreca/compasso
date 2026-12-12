import { Group, Text } from '@mantine/core';
import Link from 'next/link';
import classes from './Marca.module.css';

/** Nome do produto, usado no topo das telas. */
export function Marca({ href = '/' }: { href?: string }) {
  return (
    <Link href={href} className={classes.link} aria-label="Compasso — página inicial">
      <Group gap={6} wrap="nowrap">
        <span className={classes.simbolo} aria-hidden />
        <Text component="span" className={classes.nome}>
          compasso
        </Text>
      </Group>
    </Link>
  );
}
