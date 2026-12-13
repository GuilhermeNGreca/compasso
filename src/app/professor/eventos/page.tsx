import { Grid, GridCol, Paper, Stack, Text, Title } from '@mantine/core';
import type { Metadata } from 'next';
import { hojeIso } from '@/lib/dayjs';
import { FormularioEvento } from '@/modules/eventos/components/FormularioEvento';
import { ListaEventos } from '@/modules/eventos/components/ListaEventos';
import { listarEventos } from '@/modules/eventos/eventos.service';
import { exigirProfessor } from '@/modules/professores/acesso';

export const metadata: Metadata = { title: 'Eventos' };

export default async function PaginaMeusEventos() {
  const { escola, professor } = await exigirProfessor({ soIndependente: true });
  const eventos = await listarEventos(escola.id, { professorId: professor.id });

  return (
    <Stack gap="lg">
      <div>
        <Title order={2}>Eventos</Title>
        <Text c="dimmed">
          Seus eventos, com alunos das suas turmas. O que entra divide com a escola como as
          mensalidades ({professor.percentualProfessor}% para você).
        </Text>
      </div>
      <Grid gap="lg">
        <GridCol span={{ base: 12, md: 7 }} order={{ base: 2, md: 1 }}>
          <ListaEventos eventos={eventos} hoje={hojeIso()} base="/professor/eventos" />
        </GridCol>
        <GridCol span={{ base: 12, md: 5 }} order={{ base: 1, md: 2 }}>
          <Paper withBorder p="md">
            <Title order={4} mb="sm">
              Novo evento
            </Title>
            <FormularioEvento area="professor" />
          </Paper>
        </GridCol>
      </Grid>
    </Stack>
  );
}
