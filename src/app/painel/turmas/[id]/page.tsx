import { Alert, Badge, Group, Stack, Title } from '@mantine/core';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TextoLink } from '@/components/ui/Links';
import { exigirPapel } from '@/lib/auth/sessao';
import { listarProfessores } from '@/modules/professores/professores.service';
import { BotaoSituacaoTurma } from '@/modules/turmas/components/BotaoSituacaoTurma';
import { FormularioTurma } from '@/modules/turmas/components/FormularioTurma';
import { buscarTurma, listarModalidadesComNiveis } from '@/modules/turmas/turmas.service';

export const metadata: Metadata = { title: 'Turma' };

export default async function PaginaTurma(props: PageProps<'/painel/turmas/[id]'>) {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const { id } = await props.params;
  const { criada } = await props.searchParams;
  const [turma, modalidades, professores] = await Promise.all([
    buscarTurma(escola.id, id),
    listarModalidadesComNiveis(escola.id),
    listarProfessores(escola.id),
  ]);
  if (!turma) notFound();

  return (
    <Stack gap="lg">
      <div>
        <TextoLink href="/painel/turmas" size="sm">
          Voltar para turmas
        </TextoLink>
        <Group justify="space-between" mt={4}>
          <Group gap="sm">
            <Title order={2}>{turma.nome}</Title>
            {!turma.ativa && (
              <Badge color="gray" variant="light" tt="none">
                Arquivada
              </Badge>
            )}
          </Group>
          <BotaoSituacaoTurma turma={turma} />
        </Group>
      </div>

      {criada && (
        <Alert color="green" variant="light" maw={760}>
          Turma criada. Agora ela aparece para matrícula.
        </Alert>
      )}

      <FormularioTurma
        turma={turma}
        modalidades={modalidades}
        professores={professores.filter((p) => p.ativo || p.id === turma.professorId)}
      />
    </Stack>
  );
}
