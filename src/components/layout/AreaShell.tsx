'use client';

import { AppShell, Burger, Button, Group, NavLink, ScrollArea, Text } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { IconArrowsExchange } from '@tabler/icons-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ComponentType, ReactNode } from 'react';
import { Marca } from '@/components/ui/Marca';
import { BotaoSair } from '@/modules/usuarios/components/BotaoSair';
import classes from './AreaShell.module.css';

export type ItemMenu = {
  rotulo: string;
  href: string;
  icone: ComponentType<{ size?: number; stroke?: number }>;
};

type AreaShellProps = {
  nomeArea: string;
  /** Nome da escola atual (o admin não tem) */
  nomeEscola?: string;
  inicio: string;
  itens: ItemMenu[];
  rodapeMenu?: ReactNode;
  children: ReactNode;
};

/**
 * Estrutura base das áreas internas (painel, professor, admin):
 * topo de 56px e menu lateral de 220px, que vira gaveta no celular.
 */
export function AreaShell({
  nomeArea,
  nomeEscola,
  inicio,
  itens,
  rodapeMenu,
  children,
}: AreaShellProps) {
  const [aberto, { toggle, close }] = useDisclosure();
  const caminho = usePathname();

  // O item "início" só fica ativo na própria página; os outros também nas subpáginas
  function estaAtivo(href: string) {
    return href === inicio ? caminho === href : caminho.startsWith(href);
  }

  return (
    <AppShell
      header={{ height: 56 }}
      navbar={{ width: 220, breakpoint: 'sm', collapsed: { mobile: !aberto } }}
      padding="lg"
    >
      <AppShell.Header className={classes.topo}>
        <Group h="100%" px="md" justify="space-between" wrap="nowrap">
          <Group gap="sm" wrap="nowrap">
            <Burger
              opened={aberto}
              onClick={toggle}
              hiddenFrom="sm"
              size="sm"
              aria-label="Abrir menu"
            />
            <Marca href={inicio} />
            <Text size="sm" c="dimmed" visibleFrom="xs" className={classes.nomeArea}>
              {nomeEscola ? `${nomeArea}, ${nomeEscola}` : nomeArea}
            </Text>
          </Group>
          <Group gap={4} wrap="nowrap">
            <Button
              component={Link}
              href="/escolher-area"
              variant="default"
              size="xs"
              leftSection={<IconArrowsExchange size={16} />}
            >
              Trocar área
            </Button>
            <BotaoSair />
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar p="xs">
        <AppShell.Section grow component={ScrollArea}>
          {itens.map((item) => (
            <NavLink
              key={item.href}
              component={Link}
              href={item.href}
              label={item.rotulo}
              leftSection={<item.icone size={18} stroke={1.75} />}
              active={estaAtivo(item.href)}
              onClick={close}
              className={classes.item}
            />
          ))}
        </AppShell.Section>
        {rodapeMenu && (
          <AppShell.Section className={classes.rodapeMenu}>{rodapeMenu}</AppShell.Section>
        )}
      </AppShell.Navbar>

      <AppShell.Main className={classes.conteudo}>{children}</AppShell.Main>
    </AppShell>
  );
}
