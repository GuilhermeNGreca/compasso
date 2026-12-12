import { Stack, Title } from '@mantine/core';
import type { Metadata } from 'next';
import { mensalidadesFicticias } from '@/lib/dados-ficticios';
import { CartaoMensalidade } from '@/modules/financeiro/components/CartaoMensalidade';

export const metadata: Metadata = { title: 'Mensalidades' };

export default function PaginaMensalidades() {
  return (
    <Stack gap="md">
      <Title order={2}>Mensalidades</Title>
      {mensalidadesFicticias.map((mensalidade) => (
        <CartaoMensalidade key={mensalidade.id} mensalidade={mensalidade} />
      ))}
    </Stack>
  );
}
