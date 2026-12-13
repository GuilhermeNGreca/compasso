'use client';

import { Button } from '@mantine/core';
import { useActionState } from 'react';
import { useAvisoDoResultado } from '@/components/ui/useAvisoDoResultado';
import { ESTADO_INICIAL, type EstadoAcao } from '@/lib/acoes';

export function BotaoRetirarAviso({
  avisoId,
  retirar,
}: {
  avisoId: string;
  retirar: (estado: EstadoAcao, dados: FormData) => Promise<EstadoAcao>;
}) {
  const [estado, acao, enviando] = useActionState(retirar, ESTADO_INICIAL);
  useAvisoDoResultado(estado);
  return (
    <form
      action={acao}
      onSubmit={(evento) => {
        if (!window.confirm('Retirar este aviso? Ele deixa de aparecer para todos.')) {
          evento.preventDefault();
        }
      }}
    >
      <input type="hidden" name="avisoId" value={avisoId} />
      <Button type="submit" size="xs" variant="subtle" color="red" loading={enviando}>
        Retirar
      </Button>
    </form>
  );
}
