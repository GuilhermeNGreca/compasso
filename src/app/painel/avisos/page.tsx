import { Grid, GridCol, Paper, Stack, Text, Title } from '@mantine/core';
import type { Metadata } from 'next';
import { exigirPapel } from '@/lib/auth/sessao';
import { publicarAvisoDaEscola, retirarAvisoDaEscola } from '@/modules/avisos/avisos.actions';
import { listarAvisosDaEscola } from '@/modules/avisos/avisos.service';
import { BotaoRetirarAviso } from '@/modules/avisos/components/BotaoRetirarAviso';
import { FormularioAviso } from '@/modules/avisos/components/FormularioAviso';
import { ListaAvisos } from '@/modules/avisos/components/ListaAvisos';
import { listarTurmasDaEscola } from '@/modules/turmas/turmas.service';

export const metadata: Metadata = { title: 'Avisos' };

export default async function PaginaAvisos() {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const [avisos, turmas] = await Promise.all([
    listarAvisosDaEscola(escola.id),
    listarTurmasDaEscola(escola.id),
  ]);

  return (
    <Stack gap="lg">
      <div>
        <Title order={2}>Avisos</Title>
        <Text c="dimmed">
          Aparecem no portal dos alunos e responsáveis e na área dos professores.
        </Text>
      </div>
      <Grid gap="lg">
        <GridCol span={{ base: 12, md: 5 }}>
          <Paper withBorder p="md">
            <FormularioAviso
              turmas={turmas.filter((t) => t.ativa)}
              escolaToda
              publicar={publicarAvisoDaEscola}
            />
          </Paper>
        </GridCol>
        <GridCol span={{ base: 12, md: 7 }}>
          <ListaAvisos
            avisos={avisos}
            acao={(aviso) => (
              <BotaoRetirarAviso avisoId={aviso.id} retirar={retirarAvisoDaEscola} />
            )}
          />
        </GridCol>
      </Grid>
    </Stack>
  );
}
