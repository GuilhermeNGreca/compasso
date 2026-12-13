'use client';

import { Button } from '@mantine/core';
import { useActionState } from 'react';
import { useAvisoDoResultado } from '@/components/ui/useAvisoDoResultado';
import { ESTADO_INICIAL } from '@/lib/acoes';
import { desmarcar } from '../reposicoes.actions';

export function BotaoDesmarcar({ reposicaoId }: { reposicaoId: string }) {
  const [estado, acao, enviando] = useActionState(desmarcar, ESTADO_INICIAL);
  useAvisoDoResultado(estado);
  return (
    <form action={acao}>
      <input type="hidden" name="reposicaoId" value={reposicaoId} />
      <Button type="submit" size="xs" variant="default" loading={enviando}>
        Desmarcar
      </Button>
    </form>
  );
}
