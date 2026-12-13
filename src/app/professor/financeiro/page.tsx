import {
  Group,
  SimpleGrid,
  Stack,
  Tabs,
  TabsList,
  TabsPanel,
  TabsTab,
  Text,
  Title,
} from '@mantine/core';
import {
  IconArrowsSplit,
  IconChevronLeft,
  IconChevronRight,
  IconReceipt,
  IconScale,
  IconWallet,
} from '@tabler/icons-react';
import type { Metadata } from 'next';
import { IconeLink } from '@/components/ui/Links';
import { StatCard } from '@/components/ui/StatCard';
import { formatarMoeda } from '@/lib/format';
import { FormularioRegras } from '@/modules/escolas/components/FormularioRegras';
import { buscarRegrasDoIndependente } from '@/modules/escolas/escolas.service';
import { somarMeses } from '@/modules/financeiro/calculos';
import { ListaCobrancas } from '@/modules/financeiro/components/ListaCobrancas';
import { mesSchema } from '@/modules/financeiro/financeiro.schemas';
import {
  listarInadimplencia,
  listarMensalidadesDoMes,
  mesAtual,
  relatorioDoIndependente,
} from '@/modules/financeiro/financeiro.service';
import { ListaPlanos } from '@/modules/matriculas/components/ListaPlanos';
import { listarPlanos } from '@/modules/matriculas/matriculas.service';
import { exigirProfessor } from '@/modules/professores/acesso';
import { salvarMeuPlano, salvarMinhasRegras } from '@/modules/professores/professor.actions';

export const metadata: Metadata = { title: 'Meu financeiro' };

export default async function PaginaMeuFinanceiro(props: PageProps<'/professor/financeiro'>) {
  const { escola, professor } = await exigirProfessor({ soIndependente: true });
  const { mes: parametro } = await props.searchParams;
  const lido = mesSchema.safeParse(parametro);
  const mes = lido.success ? lido.data : mesAtual();

  const [relatorio, mensalidades, atrasadas, planos, regras] = await Promise.all([
    relatorioDoIndependente(escola.id, professor.id, mes),
    listarMensalidadesDoMes(escola.id, mes, professor.id),
    listarInadimplencia(escola.id, professor.id),
    listarPlanos(escola.id),
    buscarRegrasDoIndependente(escola.id, professor.id),
  ]);
  const meusPlanos = planos.filter((p) => p.professorDonoId === professor.id);
  const nomeDoMes = relatorio.nomeDoMes.charAt(0).toUpperCase() + relatorio.nomeDoMes.slice(1);

  return (
    <Stack gap="lg">
      <div>
        <Title order={2}>Meu financeiro</Title>
        <Text c="dimmed">
          Das suas turmas, {professor.percentualProfessor}% do que é pago fica com você e o resto
          com a escola.
        </Text>
        <Group gap={4} mt="xs">
          <IconeLink
            href={`/professor/financeiro?mes=${somarMeses(mes, -1)}`}
            variant="subtle"
            rotulo="Mês anterior"
          >
            <IconChevronLeft size={18} />
          </IconeLink>
          <Text fw={700} w={170} ta="center">
            {nomeDoMes}
          </Text>
          <IconeLink
            href={`/professor/financeiro?mes=${somarMeses(mes, 1)}`}
            variant="subtle"
            rotulo="Próximo mês"
          >
            <IconChevronRight size={18} />
          </IconeLink>
        </Group>
      </div>

      <SimpleGrid cols={{ base: 1, xs: 2, md: 4 }} spacing="md">
        <StatCard
          titulo="Pago nas suas turmas"
          valor={formatarMoeda(relatorio.movimentado)}
          icone={<IconArrowsSplit size={20} />}
          detalhe={`Escola ficou com ${formatarMoeda(relatorio.parteEscola)}`}
        />
        <StatCard
          titulo="Sua parte"
          valor={formatarMoeda(relatorio.parteProfessor)}
          icone={<IconWallet size={20} />}
          cor="green"
        />
        <StatCard
          titulo="Suas despesas"
          valor={formatarMoeda(relatorio.despesas)}
          icone={<IconReceipt size={20} />}
          cor="red"
        />
        <StatCard
          titulo="Seu saldo"
          valor={formatarMoeda(relatorio.saldo)}
          icone={<IconScale size={20} />}
          cor={relatorio.saldo >= 0 ? 'green' : 'red'}
          detalhe="Sua parte menos despesas"
        />
      </SimpleGrid>

      <Tabs defaultValue="mensalidades" keepMountedMode="display-none">
        <TabsList mb="md">
          <TabsTab value="mensalidades">Mensalidades ({mensalidades.length})</TabsTab>
          <TabsTab value="atraso">Em atraso ({atrasadas.length})</TabsTab>
          <TabsTab value="planos">Meus planos</TabsTab>
          <TabsTab value="regras">Minhas regras</TabsTab>
        </TabsList>

        <TabsPanel value="mensalidades">
          {mensalidades.length === 0 ? (
            <Text c="dimmed">Nenhuma mensalidade das suas turmas neste mês.</Text>
          ) : (
            <ListaCobrancas cobrancas={mensalidades} comAcoes={false} />
          )}
        </TabsPanel>
        <TabsPanel value="atraso">
          {atrasadas.length === 0 ? (
            <Text c="dimmed">Nenhuma mensalidade em atraso nas suas turmas.</Text>
          ) : (
            <ListaCobrancas cobrancas={atrasadas} comAtraso comAcoes={false} />
          )}
        </TabsPanel>
        <TabsPanel value="planos">
          <ListaPlanos planos={meusPlanos} independentes={null} salvar={salvarMeuPlano} />
        </TabsPanel>
        <TabsPanel value="regras">
          {regras && (
            <FormularioRegras
              regras={regras}
              salvar={salvarMinhasRegras}
              explicacaoMulta="Multa e juros são opcionais e valem para as mensalidades das suas turmas."
            />
          )}
        </TabsPanel>
      </Tabs>
    </Stack>
  );
}
