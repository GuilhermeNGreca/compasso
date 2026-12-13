import {
  Group,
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
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react';
import type { Metadata } from 'next';
import { IconeLink } from '@/components/ui/Links';
import { hojeIso } from '@/lib/dayjs';
import { formatarData, formatarMoeda } from '@/lib/format';
import { nomeDoMes, somarMeses } from '@/modules/financeiro/calculos';
import { FormularioDespesa } from '@/modules/financeiro/components/FormularioDespesa';
import { mesSchema } from '@/modules/financeiro/financeiro.schemas';
import { listarDespesasDoMes, mesAtual } from '@/modules/financeiro/financeiro.service';
import { exigirProfessor } from '@/modules/professores/acesso';
import { lancarMinhaDespesa } from '@/modules/professores/professor.actions';

export const metadata: Metadata = { title: 'Despesas' };

export default async function PaginaMinhasDespesas(props: PageProps<'/professor/despesas'>) {
  const { escola, professor } = await exigirProfessor({ soIndependente: true });
  const { mes: parametro } = await props.searchParams;
  const lido = mesSchema.safeParse(parametro);
  const mes = lido.success ? lido.data : mesAtual();
  const despesas = await listarDespesasDoMes(escola.id, mes, professor.id);
  const total = despesas.reduce((t, d) => t + d.valorCentavos, 0);
  const nome = nomeDoMes(mes);

  return (
    <Stack gap="lg">
      <div>
        <Title order={2}>Despesas</Title>
        <Text c="dimmed">Gastos das suas turmas, descontados do seu saldo.</Text>
      </div>

      <FormularioDespesa hoje={hojeIso()} lancar={lancarMinhaDespesa} />

      <Group gap={4}>
        <IconeLink
          href={`/professor/despesas?mes=${somarMeses(mes, -1)}`}
          variant="subtle"
          rotulo="Mês anterior"
        >
          <IconChevronLeft size={18} />
        </IconeLink>
        <Text fw={700} w={170} ta="center">
          {nome.charAt(0).toUpperCase() + nome.slice(1)}
        </Text>
        <IconeLink
          href={`/professor/despesas?mes=${somarMeses(mes, 1)}`}
          variant="subtle"
          rotulo="Próximo mês"
        >
          <IconChevronRight size={18} />
        </IconeLink>
        <Text size="sm" c="dimmed" ml="sm">
          Total: {formatarMoeda(total)}
        </Text>
      </Group>

      {despesas.length === 0 ? (
        <Text c="dimmed">Nenhuma despesa em {nome}.</Text>
      ) : (
        <Paper withBorder>
          <TableScrollContainer minWidth={480}>
            <Table verticalSpacing="sm" horizontalSpacing="md">
              <TableThead>
                <TableTr>
                  <TableTh>Data</TableTh>
                  <TableTh>Descrição</TableTh>
                  <TableTh>Categoria</TableTh>
                  <TableTh>Valor</TableTh>
                </TableTr>
              </TableThead>
              <TableTbody>
                {despesas.map((d) => (
                  <TableTr key={d.id}>
                    <TableTd>{formatarData(d.data)}</TableTd>
                    <TableTd>{d.descricao}</TableTd>
                    <TableTd>{d.categoria}</TableTd>
                    <TableTd>{formatarMoeda(d.valorCentavos)}</TableTd>
                  </TableTr>
                ))}
              </TableTbody>
            </Table>
          </TableScrollContainer>
        </Paper>
      )}
    </Stack>
  );
}
