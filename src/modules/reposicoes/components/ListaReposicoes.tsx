import { Badge, Group, Paper, Stack, Text } from '@mantine/core';
import { BotaoLink } from '@/components/ui/Links';
import { formatarData } from '@/lib/format';
import type { LinhaReposicao } from '../reposicoes.service';
import { BotaoDesmarcar } from './BotaoDesmarcar';

const STATUS = {
  DISPONIVEL: { rotulo: 'Disponível', cor: 'green' },
  AGENDADA: { rotulo: 'Agendada', cor: 'violet' },
  USADA: { rotulo: 'Usada', cor: 'gray' },
  EXPIRADA: { rotulo: 'Expirada', cor: 'red' },
  CANCELADA: { rotulo: 'Cancelada', cor: 'gray' },
} as const;

function origem(r: LinhaReposicao) {
  const quando = formatarData(r.dataFalta);
  return r.motivo === 'FALTA'
    ? `Faltou em ${r.turmaOrigem} em ${quando}`
    : `${r.turmaOrigem} sem aula em ${quando}`;
}

/** Créditos de reposição em linhas (funciona igual no celular e no computador). */
export function ListaReposicoes({
  reposicoes,
  vazio,
}: {
  reposicoes: LinhaReposicao[];
  vazio: string;
}) {
  if (reposicoes.length === 0) return <Text c="dimmed">{vazio}</Text>;
  return (
    <Paper withBorder>
      {reposicoes.map((r, i) => (
        <Group
          key={r.id}
          justify="space-between"
          wrap="wrap"
          gap="xs"
          p="sm"
          style={i > 0 ? { borderTop: '1px solid var(--mantine-color-gray-2)' } : undefined}
        >
          <Stack gap={2}>
            <Group gap={6}>
              <Text fw={700} size="sm">
                {r.aluno}
              </Text>
              <Badge size="sm" variant="light" color={STATUS[r.status].cor} tt="none">
                {STATUS[r.status].rotulo}
              </Badge>
            </Group>
            <Text size="xs" c="dimmed">
              {origem(r)}. {r.modalidade}.
            </Text>
            <Text size="xs">
              {r.status === 'AGENDADA' || r.status === 'USADA'
                ? `Repõe em ${r.turmaDestino ?? ''}, ${r.dataAgendada ? formatarData(r.dataAgendada) : ''}`
                : `Vale até ${formatarData(r.expiraEm)}`}
            </Text>
          </Stack>
          {r.status === 'DISPONIVEL' && (
            <BotaoLink href={`/painel/presenca/reposicoes/${r.id}`} size="xs">
              Agendar
            </BotaoLink>
          )}
          {r.status === 'AGENDADA' && <BotaoDesmarcar reposicaoId={r.id} />}
        </Group>
      ))}
    </Paper>
  );
}
