import { Paper, Stack, Text, Title } from '@mantine/core';

/** Página ainda não construída: mostra o título e uma frase curta. */
export function EmConstrucao({ titulo, descricao }: { titulo: string; descricao: string }) {
  return (
    <Stack gap="md">
      <Title order={2}>{titulo}</Title>
      <Paper withBorder p="xl">
        <Text c="dimmed">{descricao}</Text>
      </Paper>
    </Stack>
  );
}
