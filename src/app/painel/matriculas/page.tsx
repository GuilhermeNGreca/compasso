import {
  Group,
  Paper,
  Stack,
  Table,
  TableTbody,
  TableTd,
  TableTh,
  TableThead,
  TableTr,
  Text,
  Title,
} from '@mantine/core';
import { IconPlus } from '@tabler/icons-react';
import type { Metadata } from 'next';
import { BotaoLink, TextoLink } from '@/components/ui/Links';
import { exigirPapel } from '@/lib/auth/sessao';
import { formatarData, formatarMoeda } from '@/lib/format';
import { listarMatriculas } from '@/modules/matriculas/matriculas.service';

export const metadata: Metadata = { title: 'Matrículas' };

const FILTROS = [
  { status: 'ATIVA', rotulo: 'Ativas', param: '' },
  { status: 'TRANCADA', rotulo: 'Trancadas', param: '?status=trancadas' },
  { status: 'CANCELADA', rotulo: 'Canceladas', param: '?status=canceladas' },
] as const;

export default async function PaginaMatriculas(props: PageProps<'/painel/matriculas'>) {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const { status: param } = await props.searchParams;
  const filtro = FILTROS.find((f) => f.param === `?status=${param}`) ?? FILTROS[0];
  const { totais, matriculas } = await listarMatriculas(escola.id, filtro.status);
  const cancelada = filtro.status === 'CANCELADA';

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-start">
        <div>
          <Title order={2}>Matrículas</Title>
          <Text c="dimmed">Cada matrícula liga um aluno a uma turma e a um plano.</Text>
        </div>
        <BotaoLink href="/painel/matriculas/nova" leftSection={<IconPlus size={16} />}>
          Nova matrícula
        </BotaoLink>
      </Group>

      <Group gap="xs">
        {FILTROS.map((f) => (
          <BotaoLink
            key={f.status}
            href={`/painel/matriculas${f.param}`}
            size="xs"
            variant={f.status === filtro.status ? 'light' : 'default'}
          >
            {f.rotulo} ({totais[f.status]})
          </BotaoLink>
        ))}
      </Group>

      {matriculas.length === 0 && <Text c="dimmed">Nenhuma matrícula aqui.</Text>}

      {matriculas.length > 0 && (
        <>
          <Paper withBorder visibleFrom="sm">
            <Table verticalSpacing="sm" horizontalSpacing="md" highlightOnHover>
              <TableThead>
                <TableTr>
                  <TableTh>Aluno</TableTh>
                  <TableTh>Turma</TableTh>
                  <TableTh>Plano</TableTh>
                  <TableTh>Mensalidade</TableTh>
                  <TableTh>{cancelada ? 'Saída' : 'Vencimento'}</TableTh>
                </TableTr>
              </TableThead>
              <TableTbody>
                {matriculas.map((m) => (
                  <TableTr key={m.id}>
                    <TableTd>
                      <TextoLink href={`/painel/matriculas/${m.id}`} fw={600} c="inherit">
                        {m.aluno}
                      </TextoLink>
                    </TableTd>
                    <TableTd>{m.turma}</TableTd>
                    <TableTd>{m.plano}</TableTd>
                    <TableTd>{formatarMoeda(m.mensalidadeCentavos)}</TableTd>
                    <TableTd>
                      {cancelada && m.dataFim ? formatarData(m.dataFim) : `Dia ${m.diaVencimento}`}
                    </TableTd>
                  </TableTr>
                ))}
              </TableTbody>
            </Table>
          </Paper>

          <Stack gap="xs" hiddenFrom="sm">
            {matriculas.map((m) => (
              <Paper key={m.id} withBorder p="sm">
                <TextoLink href={`/painel/matriculas/${m.id}`} fw={700} c="inherit">
                  {m.aluno}
                </TextoLink>
                <Text size="sm">{m.turma}</Text>
                <Text size="sm" c="dimmed">
                  {formatarMoeda(m.mensalidadeCentavos)},{' '}
                  {cancelada && m.dataFim
                    ? `saiu em ${formatarData(m.dataFim)}`
                    : `vence dia ${m.diaVencimento}`}
                </Text>
              </Paper>
            ))}
          </Stack>
        </>
      )}
    </Stack>
  );
}
