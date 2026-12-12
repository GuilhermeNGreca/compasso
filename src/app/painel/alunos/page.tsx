import { Stack, Text, Title } from '@mantine/core';
import type { Metadata } from 'next';
import { exigirPapel } from '@/lib/auth/sessao';
import { listarAlunosDaEscola } from '@/modules/alunos/alunos.service';
import { TabelaAlunos } from '@/modules/alunos/components/TabelaAlunos';

export const metadata: Metadata = { title: 'Alunos' };

export default async function PaginaAlunos() {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const alunos = await listarAlunosDaEscola(escola.id);

  return (
    <Stack gap="lg">
      <div>
        <Title order={2}>Alunos</Title>
        <Text c="dimmed">
          Alunos com cadastro ativo (inclusive com matrícula trancada) e a situação da mensalidade
          de cada um.
        </Text>
      </div>
      <TabelaAlunos alunos={alunos} />
    </Stack>
  );
}
