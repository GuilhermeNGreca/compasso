import { Group, Paper, Stack, Text } from '@mantine/core';
import type { ReactNode } from 'react';
import { formatarData } from '@/lib/format';
import type { LinhaAviso } from '../avisos.service';

/** Lista de avisos. `acao` devolve o botão de cada aviso (ou nada). */
export function ListaAvisos({
  avisos,
  acao,
}: {
  avisos: LinhaAviso[];
  acao?: (aviso: LinhaAviso) => ReactNode;
}) {
  if (avisos.length === 0) return <Text c="dimmed">Nenhum aviso por enquanto.</Text>;
  return (
    <Stack gap="sm">
      {avisos.map((aviso) => (
        <Paper key={aviso.id} withBorder p="md">
          <Group justify="space-between" align="flex-start" wrap="nowrap">
            <Text size="xs" c="dimmed">
              {formatarData(aviso.criadoEm)}, {aviso.autor},{' '}
              {aviso.turma ? `para a turma ${aviso.turma}` : 'para a escola toda'}
            </Text>
            {acao?.(aviso)}
          </Group>
          <Text fw={700}>{aviso.titulo}</Text>
          <Text size="sm" mt={4} style={{ whiteSpace: 'pre-line' }}>
            {aviso.mensagem}
          </Text>
        </Paper>
      ))}
    </Stack>
  );
}
