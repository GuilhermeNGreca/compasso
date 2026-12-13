import { Stack, Text, Title } from '@mantine/core';
import type { Metadata } from 'next';
import { TelaChamada } from '@/modules/presencas/components/TelaChamada';
import { salvarChamada } from '@/modules/presencas/presencas.actions';
import {
  abrirChamada,
  ErroPresenca,
  type ChamadaAberta,
} from '@/modules/presencas/presencas.service';
import { exigirProfessor } from '@/modules/professores/acesso';
import { listarTurmasDoProfessor } from '@/modules/turmas/turmas.service';

export const metadata: Metadata = { title: 'Chamada' };

export default async function PaginaChamada(props: PageProps<'/professor/chamada'>) {
  const { escola, professor } = await exigirProfessor();
  const { turma: turmaId, data } = await props.searchParams;
  const turmas = await listarTurmasDoProfessor(escola.id, professor.id);

  let chamada: ChamadaAberta | null = null;
  let problema: string | null = null;
  if (typeof turmaId === 'string') {
    try {
      chamada = await abrirChamada(
        escola.id,
        turmaId,
        professor.id,
        typeof data === 'string' ? data : null,
      );
    } catch (e) {
      if (!(e instanceof ErroPresenca)) throw e;
      problema = e.message;
    }
  }

  return (
    <Stack gap="lg">
      <div>
        <Title order={2}>Chamada</Title>
        <Text c="dimmed">Escolha a turma e o dia da aula.</Text>
      </div>
      <TelaChamada
        endereco="/professor/chamada"
        turmas={turmas}
        chamada={chamada}
        problema={problema}
        salvar={salvarChamada}
      />
    </Stack>
  );
}
