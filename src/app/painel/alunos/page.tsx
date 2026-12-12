import { Stack, Text, Title } from '@mantine/core';
import type { Metadata } from 'next';
import { alunosFicticios } from '@/lib/dados-ficticios';
import { TabelaAlunos } from '@/modules/alunos/components/TabelaAlunos';

export const metadata: Metadata = { title: 'Alunos' };

export default function PaginaAlunos() {
  return (
    <Stack gap="lg">
      <div>
        <Title order={2}>Alunos</Title>
        <Text c="dimmed">Situação da mensalidade de cada aluno.</Text>
      </div>
      <TabelaAlunos alunos={alunosFicticios} />
    </Stack>
  );
}
