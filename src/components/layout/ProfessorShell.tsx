'use client';

import {
  IconCalendarEvent,
  IconChecklist,
  IconReceipt,
  IconSchool,
  IconSpeakerphone,
  IconWallet,
} from '@tabler/icons-react';
import type { ReactNode } from 'react';
import { AreaShell, type ItemMenu } from './AreaShell';

const itensDeTodos: ItemMenu[] = [
  { rotulo: 'Minhas turmas', href: '/professor', icone: IconSchool },
  { rotulo: 'Chamada', href: '/professor/chamada', icone: IconChecklist },
  { rotulo: 'Avisos', href: '/professor/avisos', icone: IconSpeakerphone },
];

// O independente cuida do próprio dinheiro: vê também financeiro, despesas e eventos
const itensDoIndependente: ItemMenu[] = [
  { rotulo: 'Meu financeiro', href: '/professor/financeiro', icone: IconWallet },
  { rotulo: 'Despesas', href: '/professor/despesas', icone: IconReceipt },
  { rotulo: 'Eventos', href: '/professor/eventos', icone: IconCalendarEvent },
];

type ProfessorShellProps = {
  nomeEscola: string;
  independente: boolean;
  children: ReactNode;
};

export function ProfessorShell({ nomeEscola, independente, children }: ProfessorShellProps) {
  const itens = independente ? [...itensDeTodos, ...itensDoIndependente] : itensDeTodos;

  return (
    <AreaShell nomeArea="Professor" nomeEscola={nomeEscola} inicio="/professor" itens={itens}>
      {children}
    </AreaShell>
  );
}
