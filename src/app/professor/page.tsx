import { Badge, Group, Paper, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import type { Metadata } from 'next';
import { BotaoLink } from '@/components/ui/Links';
import { hojeIso } from '@/lib/dayjs';
import { exigirProfessor } from '@/modules/professores/acesso';
import { diaDaSemana, resumoDosHorarios } from '@/modules/turmas/horarios';
import { listarTurmasDoProfessor } from '@/modules/turmas/turmas.service';

export const metadata: Metadata = { title: 'Minhas turmas' };

export default async function PaginaMinhasTurmas() {
  const { escola, professor } = await exigirProfessor();
  const turmas = await listarTurmasDoProfessor(escola.id, professor.id);
  const hoje = diaDaSemana(hojeIso());
  const primeiroNome = professor.nome.split(' ')[0];

  return (
    <Stack gap="lg">
      <div>
        <Title order={2}>Olá, {primeiroNome}</Title>
        <Text c="dimmed">
          {turmas.length === 0
            ? 'Você ainda não tem turmas. A escola define o professor de cada turma.'
            : `Você dá aula em ${turmas.length} turma(s).`}
        </Text>
      </div>

      <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }}>
        {turmas.map((turma) => {
          const temAulaHoje = turma.horarios.some((h) => h.diaSemana === hoje);
          return (
            <Paper key={turma.id} withBorder p="md">
              <Stack gap="sm">
                <Group justify="space-between" align="flex-start" wrap="nowrap">
                  <div>
                    <Text fw={800} size="lg">
                      {turma.nome}
                    </Text>
                    <Text size="sm" c="dimmed">
                      {turma.nivel ? `${turma.modalidade}, ${turma.nivel}` : turma.modalidade}
                    </Text>
                  </div>
                  {temAulaHoje && (
                    <Badge color="violet" variant="light" tt="none" style={{ flexShrink: 0 }}>
                      Aula hoje
                    </Badge>
                  )}
                </Group>
                <Stack gap={2}>
                  {resumoDosHorarios(turma.horarios).map((linha) => (
                    <Text key={linha} size="sm" fw={600}>
                      {linha}
                    </Text>
                  ))}
                </Stack>
                <Text size="sm">
                  {turma.ocupadas} aluno(s) de {turma.capacidade}
                </Text>
                <Group gap="xs">
                  <BotaoLink href={`/professor/chamada?turma=${turma.id}`} size="xs">
                    Fazer chamada
                  </BotaoLink>
                  <BotaoLink href={`/professor/turmas/${turma.id}`} size="xs" variant="default">
                    Ver alunos
                  </BotaoLink>
                </Group>
              </Stack>
            </Paper>
          );
        })}
      </SimpleGrid>
    </Stack>
  );
}
