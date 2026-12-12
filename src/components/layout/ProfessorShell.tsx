'use client';

import { SegmentedControl, Stack, Text } from '@mantine/core';
import {
  IconCalendarEvent,
  IconChecklist,
  IconReceipt,
  IconSchool,
  IconSpeakerphone,
  IconWallet,
} from '@tabler/icons-react';
import { useState, type ReactNode } from 'react';
import { AreaShell, type ItemMenu } from './AreaShell';

type TipoProfessor = 'CONTRATADO' | 'INDEPENDENTE';

const itensDeTodos: ItemMenu[] = [
  { rotulo: 'Minhas turmas', href: '/professor', icone: IconSchool },
  { rotulo: 'Chamada', href: '/professor/chamada', icone: IconChecklist },
  { rotulo: 'Avisos', href: '/professor/avisos', icone: IconSpeakerphone },
];

const itensDoIndependente: ItemMenu[] = [
  { rotulo: 'Meu financeiro', href: '/professor/financeiro', icone: IconWallet },
  { rotulo: 'Despesas', href: '/professor/despesas', icone: IconReceipt },
  { rotulo: 'Eventos', href: '/professor/eventos', icone: IconCalendarEvent },
];

export function ProfessorShell({ children }: { children: ReactNode }) {
  // Seletor FICTÍCIO (Etapa 3): na Etapa 5 o tipo vem do cadastro do professor
  const [tipo, setTipo] = useState<TipoProfessor>('INDEPENDENTE');
  const itens = tipo === 'INDEPENDENTE' ? [...itensDeTodos, ...itensDoIndependente] : itensDeTodos;

  const seletor = (
    <Stack gap={4}>
      <Text size="xs" c="dimmed">
        Ver menu como (teste)
      </Text>
      <SegmentedControl
        size="xs"
        fullWidth
        value={tipo}
        onChange={(valor) => setTipo(valor as TipoProfessor)}
        data={[
          { value: 'CONTRATADO', label: 'Contratado' },
          { value: 'INDEPENDENTE', label: 'Independente' },
        ]}
      />
    </Stack>
  );

  return (
    <AreaShell nomeArea="Área do professor" inicio="/professor" itens={itens} rodapeMenu={seletor}>
      {children}
    </AreaShell>
  );
}
