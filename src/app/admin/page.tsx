import {
  Badge,
  Paper,
  Stack,
  Table,
  TableScrollContainer,
  TableTbody,
  TableTd,
  TableTh,
  TableThead,
  TableTr,
  Text,
  Title,
} from '@mantine/core';
import type { Metadata } from 'next';
import { exigirAdmin } from '@/lib/auth/sessao';
import { BotaoStatusEscola, FormularioLimite } from '@/modules/plataforma/components/AcoesEscola';
import { listarEscolas } from '@/modules/plataforma/plataforma.service';

export const metadata: Metadata = { title: 'Escolas' };

export default async function PaginaAdmin() {
  await exigirAdmin();
  const escolas = await listarEscolas();

  return (
    <Stack gap="lg">
      <div>
        <Title order={2}>Escolas</Title>
        <Text c="dimmed">
          Escolas cadastradas na plataforma. Bloquear impede o acesso de todos da escola.
        </Text>
      </div>
      <Paper withBorder>
        <TableScrollContainer minWidth={640}>
          <Table verticalSpacing="sm" horizontalSpacing="md">
            <TableThead>
              <TableTr>
                <TableTh>Escola</TableTh>
                <TableTh>Status</TableTh>
                <TableTh>Professores independentes (usados de limite)</TableTh>
                <TableTh />
              </TableTr>
            </TableThead>
            <TableTbody>
              {escolas.map((escola) => (
                <TableTr key={escola.id}>
                  <TableTd fw={600}>{escola.nome}</TableTd>
                  <TableTd>
                    <Badge
                      color={escola.status === 'ATIVA' ? 'green' : 'red'}
                      variant="light"
                      radius="sm"
                      tt="none"
                    >
                      {escola.status === 'ATIVA' ? 'Ativa' : 'Bloqueada'}
                    </Badge>
                  </TableTd>
                  <TableTd>
                    <FormularioLimite escola={escola} />
                  </TableTd>
                  <TableTd>
                    <BotaoStatusEscola escola={escola} />
                  </TableTd>
                </TableTr>
              ))}
            </TableTbody>
          </Table>
        </TableScrollContainer>
      </Paper>
    </Stack>
  );
}
