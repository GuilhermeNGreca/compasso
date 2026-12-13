import { Group, Paper, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TextoLink } from '@/components/ui/Links';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { exigirPapel } from '@/lib/auth/sessao';
import { formatarData, formatarMoeda } from '@/lib/format';
import { AcoesCobranca } from '@/modules/financeiro/components/AcoesCobranca';
import { buscarCobrancaDetalhada } from '@/modules/financeiro/financeiro.service';

export const metadata: Metadata = { title: 'Cobrança' };

const NOMES_METODO = {
  PIX: 'Pix',
  BOLETO: 'Boleto',
  CARTAO: 'Cartão',
  DINHEIRO: 'Dinheiro',
} as const;

function Linha({ rotulo, valor, forte }: { rotulo: string; valor: string; forte?: boolean }) {
  return (
    <Group justify="space-between">
      <Text size="sm" c={forte ? undefined : 'dimmed'} fw={forte ? 700 : undefined}>
        {rotulo}
      </Text>
      <Text size={forte ? 'lg' : 'sm'} fw={forte ? 800 : 500}>
        {valor}
      </Text>
    </Group>
  );
}

export default async function PaginaCobranca(
  props: PageProps<'/painel/financeiro/cobrancas/[id]'>,
) {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const { id } = await props.params;
  const cobranca = await buscarCobrancaDetalhada(escola.id, id);
  if (!cobranca) notFound();
  const paga = cobranca.situacao === 'PAGA';

  return (
    <Stack gap="lg">
      <div>
        <TextoLink href="/painel/financeiro" size="sm">
          Voltar para o financeiro
        </TextoLink>
        <Group gap="sm" mt={4}>
          <Title order={2}>{cobranca.aluno}</Title>
          <StatusBadge situacao={cobranca.situacao} />
        </Group>
        <Text c="dimmed">{cobranca.descricao}</Text>
      </div>

      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
        <Paper withBorder p="md">
          <Stack gap="xs">
            <Linha rotulo="Vencimento" valor={formatarData(cobranca.vencimento)} />
            <Linha
              rotulo="Valor da mensalidade"
              valor={formatarMoeda(cobranca.valorOriginalCentavos)}
            />
            {cobranca.descontoCentavos > 0 && (
              <Linha rotulo="Desconto" valor={`- ${formatarMoeda(cobranca.descontoCentavos)}`} />
            )}
            {cobranca.multaCentavos > 0 && (
              <Linha rotulo="Multa por atraso" valor={formatarMoeda(cobranca.multaCentavos)} />
            )}
            {cobranca.jurosCentavos > 0 && (
              <Linha
                rotulo={paga ? 'Juros' : `Juros (${cobranca.diasDeAtraso} dias)`}
                valor={formatarMoeda(cobranca.jurosCentavos)}
              />
            )}
            {paga ? (
              <>
                <Linha
                  rotulo="Valor pago"
                  valor={formatarMoeda(cobranca.valorPagoCentavos ?? 0)}
                  forte
                />
                <Text size="sm" c="dimmed">
                  Pago em {cobranca.pagoEm ? formatarData(cobranca.pagoEm) : '-'}
                  {cobranca.metodo ? `, por ${NOMES_METODO[cobranca.metodo]}` : ''}.
                </Text>
              </>
            ) : (
              <Linha
                rotulo="Total hoje"
                valor={formatarMoeda(cobranca.devidoCentavos ?? 0)}
                forte
              />
            )}
            {cobranca.donoDoDinheiro && cobranca.percentualProfessor !== null && (
              <Text size="sm" c="dimmed" mt="xs">
                {`Turma de professor independente. Divisão: ${cobranca.percentualProfessor}% para ${cobranca.donoDoDinheiro} e ${100 - cobranca.percentualProfessor}% para a escola.`}
              </Text>
            )}
            <TextoLink href={`/painel/alunos/${cobranca.alunoId}`} size="sm" mt="xs">
              Ver cadastro do aluno
            </TextoLink>
          </Stack>
        </Paper>

        {!paga && (
          <AcoesCobranca
            cobrancaId={cobranca.id}
            devidoCentavos={cobranca.devidoCentavos ?? 0}
            linkPagamento={cobranca.linkPagamento}
          />
        )}
      </SimpleGrid>
    </Stack>
  );
}
