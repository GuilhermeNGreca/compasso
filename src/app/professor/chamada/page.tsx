import { Alert, Group, Paper, Stack, Text, Title } from '@mantine/core';
import type { Metadata } from 'next';
import { BotaoLink } from '@/components/ui/Links';
import { formatarData } from '@/lib/format';
import { FormularioChamada } from '@/modules/presencas/components/FormularioChamada';
import {
  abrirChamada,
  ErroPresenca,
  type ChamadaAberta,
} from '@/modules/presencas/presencas.service';
import { exigirProfessor } from '@/modules/professores/acesso';
import { NOMES_DIAS, diaDaSemana } from '@/modules/turmas/horarios';
import { listarTurmasDoProfessor } from '@/modules/turmas/turmas.service';

export const metadata: Metadata = { title: 'Chamada' };

function nomeDaData(data: string) {
  return `${NOMES_DIAS[diaDaSemana(data)]}, ${formatarData(data).slice(0, 5)}`;
}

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

      <Group gap="xs">
        {turmas.map((t) => (
          <BotaoLink
            key={t.id}
            href={`/professor/chamada?turma=${t.id}`}
            size="xs"
            variant={chamada?.turma.id === t.id ? 'filled' : 'default'}
          >
            {t.nome}
          </BotaoLink>
        ))}
      </Group>
      {turmas.length === 0 && <Text c="dimmed">Você ainda não tem turmas.</Text>}

      {problema && (
        <Alert color="red" variant="light">
          {problema}
        </Alert>
      )}

      {chamada && (
        <Stack gap="md" maw={640}>
          <Paper withBorder p="md">
            <Text fw={700} mb="xs">
              {chamada.turma.nome}: dia da aula
            </Text>
            <Group gap="xs">
              {chamada.datas.map((d) => (
                <BotaoLink
                  key={d}
                  href={`/professor/chamada?turma=${chamada.turma.id}&data=${d}`}
                  size="xs"
                  variant={d === chamada.data ? 'light' : 'subtle'}
                >
                  {nomeDaData(d)}
                </BotaoLink>
              ))}
            </Group>
          </Paper>

          {chamada.data && (
            <>
              <Text size="sm" c="dimmed">
                {chamada.jaFeita
                  ? `Chamada de ${nomeDaData(chamada.data)} já feita. Você pode corrigir e salvar de novo.`
                  : `Chamada de ${nomeDaData(chamada.data)}. Todos começam como presentes: marque as faltas.`}
              </Text>
              {chamada.alunos.length === 0 ? (
                <Text c="dimmed">Nenhum aluno matriculado nesta turma.</Text>
              ) : (
                <FormularioChamada
                  key={chamada.data}
                  turmaId={chamada.turma.id}
                  data={chamada.data}
                  alunos={chamada.alunos}
                />
              )}
            </>
          )}
        </Stack>
      )}
    </Stack>
  );
}
