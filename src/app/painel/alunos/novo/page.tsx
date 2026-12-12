import { Stack, Text, Title } from '@mantine/core';
import type { Metadata } from 'next';
import { exigirPapel } from '@/lib/auth/sessao';
import { listarResponsaveis } from '@/modules/alunos/alunos.service';
import { FormularioNovoAluno } from '@/modules/alunos/components/FormularioNovoAluno';

export const metadata: Metadata = { title: 'Novo aluno' };

export default async function PaginaNovoAluno() {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const responsaveis = await listarResponsaveis(escola.id);

  return (
    <Stack gap="lg">
      <div>
        <Title order={2}>Novo aluno</Title>
        <Text c="dimmed">Cadastre o aluno e o responsável juntos. A matrícula vem depois.</Text>
      </div>
      <FormularioNovoAluno responsaveis={responsaveis} />
    </Stack>
  );
}
