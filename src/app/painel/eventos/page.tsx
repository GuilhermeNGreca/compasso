import { Grid, GridCol, Paper, Stack, Text, Title } from '@mantine/core';
import type { Metadata } from 'next';
import { exigirPapel } from '@/lib/auth/sessao';
import { hojeIso } from '@/lib/dayjs';
import { FormularioEvento } from '@/modules/eventos/components/FormularioEvento';
import { ListaEventos } from '@/modules/eventos/components/ListaEventos';
import { listarEventos } from '@/modules/eventos/eventos.service';

export const metadata: Metadata = { title: 'Eventos' };

export default async function PaginaEventos() {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  // A escola vê os eventos dela e os dos professores independentes
  const eventos = await listarEventos(escola.id, { professorId: null });

  return (
    <Stack gap="lg">
      <div>
        <Title order={2}>Eventos</Title>
        <Text c="dimmed">
          Espetáculos, workshops e passeios. Evento pago gera cobrança no portal.
        </Text>
      </div>
      <Grid gap="lg">
        <GridCol span={{ base: 12, md: 7 }} order={{ base: 2, md: 1 }}>
          <ListaEventos eventos={eventos} hoje={hojeIso()} base="/painel/eventos" />
        </GridCol>
        <GridCol span={{ base: 12, md: 5 }} order={{ base: 1, md: 2 }}>
          <Paper withBorder p="md">
            <Title order={4} mb="sm">
              Novo evento
            </Title>
            <FormularioEvento area="painel" />
          </Paper>
        </GridCol>
      </Grid>
    </Stack>
  );
}
