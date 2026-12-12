import { Badge, Group, Paper, Progress, Stack, Text } from '@mantine/core';
import { TextoLink } from '@/components/ui/Links';
import { resumoDosHorarios } from '../horarios';
import type { TurmaResumo } from '../turmas.service';
import classes from './CartaoTurma.module.css';

function corDaOcupacao(ocupadas: number, capacidade: number) {
  if (ocupadas >= capacidade) return 'red';
  if (ocupadas / capacidade >= 0.8) return 'yellow';
  return 'violet';
}

export function CartaoTurma({ turma }: { turma: TurmaResumo }) {
  const lotada = turma.ocupadas >= turma.capacidade;
  const publico =
    turma.idadeMin !== null && turma.idadeMax !== null
      ? `${turma.idadeMin} a ${turma.idadeMax} anos`
      : turma.idadeMin !== null
        ? `A partir de ${turma.idadeMin} anos`
        : turma.idadeMax !== null
          ? `Até ${turma.idadeMax} anos`
          : null;

  return (
    <Paper withBorder p="md" className={classes.cartao} data-arquivada={!turma.ativa || undefined}>
      <Stack gap="sm" h="100%">
        <div>
          <Group justify="space-between" align="flex-start" wrap="nowrap" gap="xs">
            <TextoLink href={`/painel/turmas/${turma.id}`} fw={800} size="lg" c="inherit">
              {turma.nome}
            </TextoLink>
            {lotada && turma.ativa && (
              <Badge color="red" variant="light" tt="none" style={{ flexShrink: 0 }}>
                Lotada
              </Badge>
            )}
          </Group>
          <Text size="sm" c="dimmed">
            {turma.nivel ? `${turma.modalidade}, ${turma.nivel}` : turma.modalidade}
            {publico ? `. ${publico}` : ''}
          </Text>
        </div>

        <Stack gap={2}>
          {resumoDosHorarios(turma.horarios).map((linha) => (
            <Text key={linha} size="sm" fw={600}>
              {linha}
            </Text>
          ))}
        </Stack>

        <Group gap="xs">
          <Text size="sm">{turma.professor ?? 'Professor a definir'}</Text>
          {turma.donoDoDinheiro && (
            <Badge color="grape" variant="light" tt="none" size="sm">
              Independente
            </Badge>
          )}
        </Group>

        <div className={classes.ocupacao}>
          <Group justify="space-between" mb={4}>
            <Text size="xs" c="dimmed">
              Alunos ativos
            </Text>
            <Text size="xs" fw={700}>
              {turma.ocupadas} de {turma.capacidade}
            </Text>
          </Group>
          <Progress
            value={Math.min(100, (turma.ocupadas / turma.capacidade) * 100)}
            color={corDaOcupacao(turma.ocupadas, turma.capacidade)}
            size="sm"
            aria-label={`${turma.ocupadas} de ${turma.capacidade} vagas ocupadas`}
          />
        </div>
      </Stack>
    </Paper>
  );
}
