'use client';

import { Button, Container, Text, UnstyledButton } from '@mantine/core';
import {
  IconArrowsExchange,
  IconCalendarTime,
  IconHome,
  IconReceipt2,
  IconSpeakerphone,
} from '@tabler/icons-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { BotaoSair } from '@/modules/usuarios/components/BotaoSair';
import classes from './PortalShell.module.css';

const itens = [
  { rotulo: 'Início', href: '/portal', icone: IconHome },
  { rotulo: 'Mensalidades', href: '/portal/mensalidades', icone: IconReceipt2 },
  { rotulo: 'Horários', href: '/portal/horarios', icone: IconCalendarTime },
  { rotulo: 'Avisos', href: '/portal/avisos', icone: IconSpeakerphone },
];

/** Portal do aluno/responsável: pensado primeiro para o celular, com menu fixo embaixo. */
export function PortalShell({ nomeEscola, children }: { nomeEscola: string; children: ReactNode }) {
  const caminho = usePathname();

  return (
    <div className={classes.pagina}>
      <header className={classes.topo}>
        <Text fw={800} className={classes.nomeEscola} truncate>
          {nomeEscola}
        </Text>
        <div className={classes.acoes}>
          <Button
            component={Link}
            href="/escolher-area"
            variant="subtle"
            size="compact-sm"
            leftSection={<IconArrowsExchange size={16} />}
          >
            Trocar área
          </Button>
          <BotaoSair compacto />
        </div>
      </header>

      <Container size="sm" className={classes.conteudo}>
        {children}
      </Container>

      <nav className={classes.menu} aria-label="Menu do portal">
        {itens.map((item) => {
          const ativo =
            item.href === '/portal' ? caminho === item.href : caminho.startsWith(item.href);
          return (
            <UnstyledButton
              key={item.href}
              component={Link}
              href={item.href}
              className={classes.itemMenu}
              data-ativo={ativo || undefined}
              aria-current={ativo ? 'page' : undefined}
            >
              <item.icone size={22} stroke={1.75} />
              <span>{item.rotulo}</span>
            </UnstyledButton>
          );
        })}
      </nav>
    </div>
  );
}
