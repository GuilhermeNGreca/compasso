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
import { escolasFicticias } from '@/lib/dados-ficticios';

export const metadata: Metadata = { title: 'Escolas' };

export default function PaginaAdmin() {
  return (
    <Stack gap="lg">
      <div>
        <Title order={2}>Escolas</Title>
        <Text c="dimmed">Escolas cadastradas na plataforma.</Text>
      </div>
      <Paper withBorder>
        <TableScrollContainer minWidth={480}>
          <Table verticalSpacing="sm" horizontalSpacing="md">
            <TableThead>
              <TableTr>
                <TableTh>Escola</TableTh>
                <TableTh>Status</TableTh>
                <TableTh>Professores independentes</TableTh>
              </TableTr>
            </TableThead>
            <TableTbody>
              {escolasFicticias.map((escola) => (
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
                    {escola.independentesUsados} de {escola.limiteIndependentes}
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
