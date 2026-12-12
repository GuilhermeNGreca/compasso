import { Stack, Text, Title } from '@mantine/core';
import type { Metadata } from 'next';
import { exigirPapel } from '@/lib/auth/sessao';
import { listarProfessores } from '@/modules/professores/professores.service';
import { FormularioTurma } from '@/modules/turmas/components/FormularioTurma';
import { listarModalidadesComNiveis } from '@/modules/turmas/turmas.service';

export const metadata: Metadata = { title: 'Nova turma' };

export default async function PaginaNovaTurma() {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const [modalidades, professores] = await Promise.all([
    listarModalidadesComNiveis(escola.id),
    listarProfessores(escola.id),
  ]);

  return (
    <Stack gap="lg">
      <div>
        <Title order={2}>Nova turma</Title>
        <Text c="dimmed">Defina a modalidade, o professor, a capacidade e os horários.</Text>
      </div>
      <FormularioTurma
        turma={null}
        modalidades={modalidades}
        professores={professores.filter((p) => p.ativo)}
      />
    </Stack>
  );
}
