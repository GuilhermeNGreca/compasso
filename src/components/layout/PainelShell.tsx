'use client';

import {
  IconCalendarEvent,
  IconCash,
  IconChecklist,
  IconFileText,
  IconHome,
  IconSchool,
  IconSettings,
  IconSpeakerphone,
  IconUserPlus,
  IconUsers,
} from '@tabler/icons-react';
import type { ReactNode } from 'react';
import { AreaShell, type ItemMenu } from './AreaShell';

const itens: ItemMenu[] = [
  { rotulo: 'Início', href: '/painel', icone: IconHome },
  { rotulo: 'Alunos', href: '/painel/alunos', icone: IconUsers },
  { rotulo: 'Turmas', href: '/painel/turmas', icone: IconSchool },
  { rotulo: 'Matrículas', href: '/painel/matriculas', icone: IconFileText },
  { rotulo: 'Financeiro', href: '/painel/financeiro', icone: IconCash },
  { rotulo: 'Presença', href: '/painel/presenca', icone: IconChecklist },
  { rotulo: 'Leads', href: '/painel/leads', icone: IconUserPlus },
  { rotulo: 'Eventos', href: '/painel/eventos', icone: IconCalendarEvent },
  { rotulo: 'Avisos', href: '/painel/avisos', icone: IconSpeakerphone },
  { rotulo: 'Configurações', href: '/painel/configuracoes', icone: IconSettings },
];

export function PainelShell({ children }: { children: ReactNode }) {
  return (
    <AreaShell nomeArea="Gestão da escola" inicio="/painel" itens={itens}>
      {children}
    </AreaShell>
  );
}
