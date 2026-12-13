'use client';

import { Button } from '@mantine/core';
import { useActionState } from 'react';
import { useAvisoDoResultado } from '@/components/ui/useAvisoDoResultado';
import { ESTADO_INICIAL } from '@/lib/acoes';
import { retirarDia } from '@/modules/reposicoes/reposicoes.actions';

export function BotaoRetirarDia({ diaId, creditos }: { diaId: string; creditos: number }) {
  const [estado, acao, enviando] = useActionState(retirarDia, ESTADO_INICIAL);
  useAvisoDoResultado(estado);
  return (
    <form
      action={acao}
      onSubmit={(evento) => {
        const aviso =
          creditos > 0
            ? `Retirar este dia? Os ${creditos} crédito(s) de reposição que ele deu e ainda não foram usados serão cancelados.`
            : 'Retirar este dia do calendário?';
        if (!window.confirm(aviso)) evento.preventDefault();
      }}
    >
      <input type="hidden" name="diaId" value={diaId} />
      <Button type="submit" size="xs" variant="subtle" color="red" loading={enviando}>
        Retirar
      </Button>
    </form>
  );
}
