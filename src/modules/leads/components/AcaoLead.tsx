'use client';

import { Button, Stack } from '@mantine/core';
import type { ReactNode } from 'react';
import { useActionState } from 'react';
import { useAvisoDoResultado } from '@/components/ui/useAvisoDoResultado';
import { ESTADO_INICIAL } from '@/lib/acoes';
import { mudarLead } from '../leads.actions';

/** Um passo do funil (contatado, agendar, perdido, reabrir), com campos extras opcionais. */
export function AcaoLead({
  leadId,
  acao,
  rotulo,
  variante = 'filled',
  cor,
  children,
}: {
  leadId: string;
  acao: 'contatado' | 'agendar' | 'perdido' | 'reabrir';
  rotulo: string;
  variante?: 'filled' | 'light' | 'default';
  cor?: string;
  children?: ReactNode;
}) {
  const [estado, enviar, enviando] = useActionState(mudarLead, ESTADO_INICIAL);
  useAvisoDoResultado(estado);
  return (
    <form action={enviar}>
      <input type="hidden" name="leadId" value={leadId} />
      <input type="hidden" name="acao" value={acao} />
      <Stack gap="xs" align="flex-start">
        {children}
        <Button type="submit" variant={variante} color={cor} loading={enviando}>
          {rotulo}
        </Button>
      </Stack>
    </form>
  );
}
