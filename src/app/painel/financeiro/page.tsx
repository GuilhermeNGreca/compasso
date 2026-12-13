import {
  Badge,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Table,
  TableScrollContainer,
  TableTbody,
  TableTd,
  TableTh,
  TableThead,
  TableTr,
  Tabs,
  TabsList,
  TabsPanel,
  TabsTab,
  Text,
  Title,
} from '@mantine/core';
import {
  IconArrowsSplit,
  IconBuildingStore,
  IconChevronLeft,
  IconChevronRight,
  IconReceipt,
  IconScale,
} from '@tabler/icons-react';
import type { Metadata } from 'next';
import { IconeLink } from '@/components/ui/Links';
import { StatCard } from '@/components/ui/StatCard';
import { exigirPapel } from '@/lib/auth/sessao';
import { hojeIso } from '@/lib/dayjs';
import { formatarData, formatarMoeda } from '@/lib/format';
import { somarMeses } from '@/modules/financeiro/calculos';
import { BotaoGerarMensalidades } from '@/modules/financeiro/components/BotaoGerarMensalidades';
import { ListaCobrancas } from '@/modules/financeiro/components/ListaCobrancas';
import { FormularioDespesa } from '@/modules/financeiro/components/FormularioDespesa';
import { mesSchema } from '@/modules/financeiro/financeiro.schemas';
import {
  listarDespesasDoMes,
  listarInadimplencia,
  listarMensalidadesDoMes,
  mesAtual,
  relatorioDoMes,
} from '@/modules/financeiro/financeiro.service';

export const metadata: Metadata = { title: 'Financeiro' };

export default async function PaginaFinanceiro(props: PageProps<'/painel/financeiro'>) {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const { mes: parametro } = await props.searchParams;
  const lido = mesSchema.safeParse(parametro);
  const mes = lido.success ? lido.data : mesAtual();

  const [relatorio, mensalidades, atrasadas, despesas] = await Promise.all([
    relatorioDoMes(escola.id, mes),
    listarMensalidadesDoMes(escola.id, mes),
    listarInadimplencia(escola.id),
    listarDespesasDoMes(escola.id, mes),
  ]);
  const totalAtrasado = atrasadas.reduce((t, c) => t + (c.devidoCentavos ?? 0), 0);
  const parteIndependentes = relatorio.independentes.reduce((t, i) => t + i.professor, 0);

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-end">
        <div>
          <Title order={2}>Financeiro</Title>
          <Group gap={4} mt={4}>
            <IconeLink
              href={`/painel/financeiro?mes=${somarMeses(mes, -1)}`}
              variant="subtle"
              rotulo="Mês anterior"
            >
              <IconChevronLeft size={18} />
            </IconeLink>
            <Text fw={700} w={170} ta="center">
              {relatorio.nomeDoMes.charAt(0).toUpperCase() + relatorio.nomeDoMes.slice(1)}
            </Text>
            <IconeLink
              href={`/painel/financeiro?mes=${somarMeses(mes, 1)}`}
              variant="subtle"
              rotulo="Próximo mês"
            >
              <IconChevronRight size={18} />
            </IconeLink>
          </Group>
        </div>
        <BotaoGerarMensalidades mes={mes} />
      </Group>

      <SimpleGrid cols={{ base: 1, xs: 2, md: 4 }} spacing="md">
        <StatCard
          titulo="Total movimentado"
          valor={formatarMoeda(relatorio.totalMovimentado)}
          icone={<IconArrowsSplit size={20} />}
          detalhe="Tudo o que foi pago no mês"
        />
        <StatCard
          titulo="Receita da escola"
          valor={formatarMoeda(relatorio.escolaCentavos)}
          icone={<IconBuildingStore size={20} />}
          cor="green"
          detalhe={`Independentes ficaram com ${formatarMoeda(parteIndependentes)}`}
        />
        <StatCard
          titulo="Despesas da escola"
          valor={formatarMoeda(relatorio.despesasEscola)}
          icone={<IconReceipt size={20} />}
          cor="red"
        />
        <StatCard
          titulo="Saldo da escola"
          valor={formatarMoeda(relatorio.saldoEscola)}
          icone={<IconScale size={20} />}
          cor={relatorio.saldoEscola >= 0 ? 'green' : 'red'}
          detalhe="Receita menos despesas"
        />
      </SimpleGrid>

      <Tabs defaultValue="mensalidades" keepMountedMode="display-none">
        <TabsList mb="md">
          <TabsTab value="mensalidades">Mensalidades ({mensalidades.length})</TabsTab>
          <TabsTab
            value="atraso"
            rightSection={
              atrasadas.length > 0 ? (
                <Badge color="red" size="sm" circle>
                  {atrasadas.length}
                </Badge>
              ) : undefined
            }
          >
            Em atraso
          </TabsTab>
          <TabsTab value="independentes">Independentes</TabsTab>
          <TabsTab value="despesas">Despesas</TabsTab>
        </TabsList>

        <TabsPanel value="mensalidades">
          {mensalidades.length === 0 ? (
            <Text c="dimmed">
              Nenhuma mensalidade de {relatorio.nomeDoMes}. Use &quot;Gerar mensalidades&quot; para
              criar as das matrículas ativas.
            </Text>
          ) : (
            <ListaCobrancas cobrancas={mensalidades} />
          )}
        </TabsPanel>

        <TabsPanel value="atraso">
          {atrasadas.length === 0 ? (
            <Text c="dimmed">Nenhuma mensalidade em atraso.</Text>
          ) : (
            <Stack gap="sm">
              <Text size="sm">
                {atrasadas.length} mensalidade(s) vencida(s), somando{' '}
                <strong>{formatarMoeda(totalAtrasado)}</strong> com multa e juros de hoje.
              </Text>
              <ListaCobrancas cobrancas={atrasadas} comAtraso />
            </Stack>
          )}
        </TabsPanel>

        <TabsPanel value="independentes">
          <Text size="sm" c="dimmed" mb="sm" maw={640}>
            O que foi pago em turmas de professores independentes, dividido pelo percentual de cada
            um.
          </Text>
          {relatorio.independentes.length === 0 ? (
            <Text c="dimmed">Nenhum movimento de independentes em {relatorio.nomeDoMes}.</Text>
          ) : (
            <Paper withBorder>
              <TableScrollContainer minWidth={640}>
                <Table verticalSpacing="sm" horizontalSpacing="md">
                  <TableThead>
                    <TableTr>
                      <TableTh>Professor</TableTh>
                      <TableTh>Movimentado</TableTh>
                      <TableTh>Parte do professor</TableTh>
                      <TableTh>Parte da escola</TableTh>
                      <TableTh>Despesas próprias</TableTh>
                    </TableTr>
                  </TableThead>
                  <TableTbody>
                    {relatorio.independentes.map((i) => (
                      <TableTr key={i.id}>
                        <TableTd fw={600}>{i.nome}</TableTd>
                        <TableTd>{formatarMoeda(i.movimentado)}</TableTd>
                        <TableTd>{formatarMoeda(i.professor)}</TableTd>
                        <TableTd>{formatarMoeda(i.escola)}</TableTd>
                        <TableTd>{formatarMoeda(i.despesas)}</TableTd>
                      </TableTr>
                    ))}
                  </TableTbody>
                </Table>
              </TableScrollContainer>
            </Paper>
          )}
        </TabsPanel>

        <TabsPanel value="despesas">
          <Stack gap="md">
            <FormularioDespesa hoje={hojeIso()} />
            {despesas.length === 0 ? (
              <Text c="dimmed">Nenhuma despesa em {relatorio.nomeDoMes}.</Text>
            ) : (
              <Paper withBorder>
                <TableScrollContainer minWidth={640}>
                  <Table verticalSpacing="sm" horizontalSpacing="md">
                    <TableThead>
                      <TableTr>
                        <TableTh>Data</TableTh>
                        <TableTh>Descrição</TableTh>
                        <TableTh>Categoria</TableTh>
                        <TableTh>De quem</TableTh>
                        <TableTh>Valor</TableTh>
                      </TableTr>
                    </TableThead>
                    <TableTbody>
                      {despesas.map((d) => (
                        <TableTr key={d.id}>
                          <TableTd>{formatarData(d.data)}</TableTd>
                          <TableTd>{d.descricao}</TableTd>
                          <TableTd>{d.categoria}</TableTd>
                          <TableTd>{d.donoDoDinheiro ?? 'Escola'}</TableTd>
                          <TableTd>{formatarMoeda(d.valorCentavos)}</TableTd>
                        </TableTr>
                      ))}
                    </TableTbody>
                  </Table>
                </TableScrollContainer>
              </Paper>
            )}
          </Stack>
        </TabsPanel>
      </Tabs>
    </Stack>
  );
}
