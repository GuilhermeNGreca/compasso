import { Paper, Stack, Text, Title } from '@mantine/core';
import type { Metadata } from 'next';
import { avisosFicticios } from '@/lib/dados-ficticios';
import { formatarData } from '@/lib/format';

export const metadata: Metadata = { title: 'Avisos' };

export default function PaginaAvisos() {
  return (
    <Stack gap="md">
      <Title order={2}>Avisos</Title>
      {avisosFicticios.map((aviso) => (
        <Paper key={aviso.id} withBorder p="md">
          <Text size="xs" c="dimmed">
            {formatarData(aviso.data)}
          </Text>
          <Text fw={700}>{aviso.titulo}</Text>
          <Text size="sm" mt={4}>
            {aviso.mensagem}
          </Text>
        </Paper>
      ))}
    </Stack>
  );
}
