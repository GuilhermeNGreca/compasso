'use client';

import { Button, Text } from '@mantine/core';
import { useActionState } from 'react';
import { ESTADO_INICIAL } from '@/lib/acoes';
import { formatarMoeda } from '@/lib/format';
import { pagarMensalidade } from '../portal.actions';

export function BotaoPagar({
  cobrancaId,
  valorCentavos,
}: {
  cobrancaId: string;
  valorCentavos: number;
}) {
  const [estado, acao, enviando] = useActionState(pagarMensalidade, ESTADO_INICIAL);
  return (
    <form action={acao}>
      <input type="hidden" name="cobrancaId" value={cobrancaId} />
      <Button type="submit" loading={enviando} aria-label={`Pagar ${formatarMoeda(valorCentavos)}`}>
        Pagar
      </Button>
      {estado.erro && (
        <Text size="xs" c="red" mt={4}>
          {estado.erro}
        </Text>
      )}
    </form>
  );
}
