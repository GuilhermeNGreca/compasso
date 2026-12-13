import { Group, Paper, Stack, Text, Title } from '@mantine/core';
import { IconFirstAidKit } from '@tabler/icons-react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BotaoLink, TextoLink } from '@/components/ui/Links';
import { hojeIso } from '@/lib/dayjs';
import { calcularIdade } from '@/modules/alunos/idade';
import { listarAlunosAtivosDaTurma } from '@/modules/matriculas/matriculas.service';
import { exigirProfessor } from '@/modules/professores/acesso';
import { resumoDosHorarios } from '@/modules/turmas/horarios';
import { buscarTurma } from '@/modules/turmas/turmas.service';

export const metadata: Metadata = { title: 'Turma' };

export default async function PaginaTurmaDoProfessor(props: PageProps<'/professor/turmas/[id]'>) {
  const { escola, professor } = await exigirProfessor();
  const { id } = await props.params;
  const turma = await buscarTurma(escola.id, id);
  // Professor só vê as turmas em que dá aula
  if (!turma || turma.professorId !== professor.id) notFound();
  const alunos = await listarAlunosAtivosDaTurma(escola.id, turma.id);
  const hoje = hojeIso();

  return (
    <Stack gap="lg">
      <div>
        <TextoLink href="/professor" size="sm">
          Voltar para minhas turmas
        </TextoLink>
        <Group justify="space-between" mt={4}>
          <Title order={2}>{turma.nome}</Title>
          <BotaoLink href={`/professor/chamada?turma=${turma.id}`}>Fazer chamada</BotaoLink>
        </Group>
        <Text c="dimmed">{resumoDosHorarios(turma.horarios).join('. ')}</Text>
      </div>

      <Paper withBorder>
        {alunos.length === 0 && (
          <Text c="dimmed" p="md">
            Nenhum aluno matriculado.
          </Text>
        )}
        {alunos.map((aluno, i) => (
          <Stack
            key={aluno.id}
            gap={4}
            p="md"
            style={i > 0 ? { borderTop: '1px solid var(--mantine-color-gray-2)' } : undefined}
          >
            <Group justify="space-between" wrap="nowrap">
              <Text fw={600}>{aluno.nome}</Text>
              {aluno.dataNascimento && (
                <Text size="sm" c="dimmed" style={{ flexShrink: 0 }}>
                  {calcularIdade(aluno.dataNascimento, hoje)} anos
                </Text>
              )}
            </Group>
            {aluno.observacoesSaude && (
              <Group gap={6} wrap="nowrap" align="flex-start">
                <IconFirstAidKit
                  size={16}
                  color="var(--mantine-color-red-6)"
                  style={{ flexShrink: 0, marginTop: 2 }}
                />
                <Text size="sm">{aluno.observacoesSaude}</Text>
              </Group>
            )}
          </Stack>
        ))}
      </Paper>
    </Stack>
  );
}
