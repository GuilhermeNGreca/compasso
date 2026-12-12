'use client';

import { IconBuildingStore } from '@tabler/icons-react';
import type { ReactNode } from 'react';
import { AreaShell, type ItemMenu } from './AreaShell';

const itens: ItemMenu[] = [{ rotulo: 'Escolas', href: '/admin', icone: IconBuildingStore }];

export function AdminShell({ children }: { children: ReactNode }) {
  return (
    <AreaShell nomeArea="Admin da plataforma" inicio="/admin" itens={itens}>
      {children}
    </AreaShell>
  );
}
