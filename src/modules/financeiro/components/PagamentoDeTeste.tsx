'use client';

import { Alert, Anchor, Button, SegmentedControl, Stack, Text } from '@mantine/core';
import { IconCircleCheck } from '@tabler/icons-react';
import Link from 'next/link';
import { useActionState, useState } from 'react';
import { ESTADO_INICIAL } from '@/lib/acoes';
import { formatarMoeda } from '@/lib/format';
import { simularPagamento } from '../pagamento-teste.actions';

export function PagamentoDeTeste({
  idExterno,
  descricao,
  valorCentavos,
  paga,
}: {
  idExterno: string;
  descricao: string;
  valorCentavos: number;
  paga: boolean;
}) {
  const [estado, acao, enviando] = useActionState(simularPagamento, ESTADO_INICIAL);
  const [metodo, setMetodo] = useState('PIX');

  if (paga || estado.sucesso) {
    return (
      <Alert color="green" variant="light" icon={<IconCircleCheck size={18} />}>
        Pagamento confirmado.{' '}
        <Anchor component={Link} href="/portal/mensalidades" fw={700}>
          Voltar para o portal
        </Anchor>
      </Alert>
    );
  }

  return (
    <form action={acao}>
      <input type="hidden" name="idExterno" value={idExterno} />
      <input type="hidden" name="metodo" value={metodo} />
      <Stack gap="md">
        <div>
          <Text size="sm" c="dimmed">
            {descricao}
          </Text>
          <Text fw={800} fz={32}>
            {formatarMoeda(valorCentavos)}
          </Text>
        </div>
        <SegmentedControl
          value={metodo}
          onChange={setMetodo}
          data={[
            { value: 'PIX', label: 'Pix' },
            { value: 'BOLETO', label: 'Boleto' },
            { value: 'CARTAO', label: 'Cartão' },
          ]}
          fullWidth
        />
        {estado.erro && (
          <Text size="sm" c="red">
            {estado.erro}
          </Text>
        )}
        <Button type="submit" size="md" loading={enviando}>
          Pagar {formatarMoeda(valorCentavos)}
        </Button>
      </Stack>
    </form>
  );
}
