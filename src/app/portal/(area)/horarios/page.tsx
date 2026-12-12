import { Paper, Stack, Text, Title } from '@mantine/core';
import type { Metadata } from 'next';
import { horariosFicticios } from '@/lib/dados-ficticios';

export const metadata: Metadata = { title: 'Horários' };

export default function PaginaHorarios() {
  return (
    <Stack gap="md">
      <Title order={2}>Horários</Title>
      {horariosFicticios.map((aula) => (
        <Paper key={`${aula.dia}-${aula.horario}`} withBorder p="md">
          <Text size="sm" c="violeta.7" fw={700}>
            {aula.dia}, {aula.horario}
          </Text>
          <Text fw={700}>{aula.turma}</Text>
          <Text size="sm" c="dimmed">
            {aula.sala}
          </Text>
        </Paper>
      ))}
    </Stack>
  );
}
