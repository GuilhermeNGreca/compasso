import { Badge, Group, Paper, Stack, Text, Title } from '@mantine/core';
import { TextoLink } from '@/components/ui/Links';
import { formatarData, formatarMoeda } from '@/lib/format';
import { diaDaSemana, NOMES_DIAS } from '@/modules/turmas/horarios';
import type { LinhaEvento } from '../eventos.service';

function Bloco({
  titulo,
  eventos,
  base,
}: {
  titulo: string;
  eventos: LinhaEvento[];
  base: string;
}) {
  if (eventos.length === 0) return null;
  return (
    <Stack gap="xs">
      <Title order={4}>{titulo}</Title>
      <Paper withBorder>
        {eventos.map((e, i) => (
          <Group
            key={e.id}
            justify="space-between"
            align="flex-start"
            wrap="nowrap"
            p="sm"
            style={i > 0 ? { borderTop: '1px solid var(--mantine-color-gray-2)' } : undefined}
          >
            <Stack gap={2}>
              <TextoLink href={`${base}/${e.id}`} fw={700} size="sm">
                {e.nome}
              </TextoLink>
              <Text size="xs" c="dimmed">
                {NOMES_DIAS[diaDaSemana(e.data)]}, {formatarData(e.data)} às {e.hora}
                {e.local ? `, ${e.local}` : ''}
              </Text>
              <Text size="xs">
                {e.participantes} participante(s),{' '}
                {e.valorCentavos > 0 ? `${formatarMoeda(e.valorCentavos)} por aluno` : 'gratuito'}
                {e.donoDoDinheiro ? `. Evento de ${e.donoDoDinheiro}` : ''}
              </Text>
            </Stack>
            {e.cancelado && (
              <Badge color="gray" variant="light" tt="none" style={{ flexShrink: 0 }}>
                Cancelado
              </Badge>
            )}
          </Group>
        ))}
      </Paper>
    </Stack>
  );
}

/** Eventos separados em próximos, já realizados e cancelados. */
export function ListaEventos({
  eventos,
  hoje,
  base,
}: {
  eventos: LinhaEvento[];
  hoje: string;
  base: string;
}) {
  if (eventos.length === 0) return <Text c="dimmed">Nenhum evento ainda. Crie o primeiro.</Text>;
  const ativos = eventos.filter((e) => !e.cancelado);
  return (
    <Stack gap="lg">
      <Bloco titulo="Próximos" eventos={ativos.filter((e) => e.data >= hoje)} base={base} />
      <Bloco
        titulo="Já realizados"
        eventos={ativos.filter((e) => e.data < hoje).reverse()}
        base={base}
      />
      <Bloco titulo="Cancelados" eventos={eventos.filter((e) => e.cancelado)} base={base} />
    </Stack>
  );
}
