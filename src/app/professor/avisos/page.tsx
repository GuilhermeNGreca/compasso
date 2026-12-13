import { Grid, GridCol, Paper, Stack, Text, Title } from '@mantine/core';
import type { Metadata } from 'next';
import { publicarAvisoDoProfessor, retirarAvisoDoProfessor } from '@/modules/avisos/avisos.actions';
import { listarAvisosParaTurmas } from '@/modules/avisos/avisos.service';
import { BotaoRetirarAviso } from '@/modules/avisos/components/BotaoRetirarAviso';
import { FormularioAviso } from '@/modules/avisos/components/FormularioAviso';
import { ListaAvisos } from '@/modules/avisos/components/ListaAvisos';
import { exigirProfessor } from '@/modules/professores/acesso';
import { listarTurmasDoProfessor } from '@/modules/turmas/turmas.service';

export const metadata: Metadata = { title: 'Avisos' };

export default async function PaginaAvisosDoProfessor() {
  const { usuario, escola, professor } = await exigirProfessor();
  const turmas = await listarTurmasDoProfessor(escola.id, professor.id);
  const avisos = await listarAvisosParaTurmas(
    escola.id,
    turmas.map((t) => t.id),
  );

  return (
    <Stack gap="lg">
      <div>
        <Title order={2}>Avisos</Title>
        <Text c="dimmed">Avisos da escola e das suas turmas.</Text>
      </div>
      <Grid gap="lg">
        {turmas.length > 0 && (
          <GridCol span={{ base: 12, md: 5 }}>
            <Paper withBorder p="md">
              <FormularioAviso
                turmas={turmas}
                escolaToda={false}
                publicar={publicarAvisoDoProfessor}
              />
            </Paper>
          </GridCol>
        )}
        <GridCol span={{ base: 12, md: turmas.length > 0 ? 7 : 12 }}>
          <ListaAvisos
            avisos={avisos}
            acao={(aviso) =>
              aviso.autorId === usuario.id ? (
                <BotaoRetirarAviso avisoId={aviso.id} retirar={retirarAvisoDoProfessor} />
              ) : null
            }
          />
        </GridCol>
      </Grid>
    </Stack>
  );
}
