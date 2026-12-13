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
} from '@mantine/core';
import { BotaoLink, TextoLink } from '@/components/ui/Links';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatarData, formatarMoeda } from '@/lib/format';
import type { LinhaCobranca } from '../financeiro.service';

const NOMES_METODO = {
  PIX: 'Pix',
  BOLETO: 'Boleto',
  CARTAO: 'Cartão',
  DINHEIRO: 'Dinheiro',
} as const;

function Recebimento({ linha, comAcoes }: { linha: LinhaCobranca; comAcoes: boolean }) {
  const href = `/painel/financeiro/cobrancas/${linha.id}`;
  // Só consulta (área do professor): mostra o pagamento, sem links para o painel
  if (!comAcoes) {
    return (
      <Text size="xs" c="dimmed">
        {linha.pagoEm
          ? `${formatarData(linha.pagoEm)}${linha.metodo ? `, ${NOMES_METODO[linha.metodo]}` : ''}`
          : 'Aguardando'}
      </Text>
    );
  }
  if (linha.situacao === 'PAGA') {
    return (
      <TextoLink href={href} size="xs" c="dimmed">
        {linha.pagoEm ? formatarData(linha.pagoEm) : 'Paga'}
        {linha.metodo ? `, ${NOMES_METODO[linha.metodo]}` : ''}
      </TextoLink>
    );
  }
  return (
    <BotaoLink href={href} size="xs" variant="light">
      Receber
    </BotaoLink>
  );
}

/** Valor da cobrança; quando há multa ou juros, mostra também quanto está devendo hoje. */
function Valor({ linha }: { linha: LinhaCobranca }) {
  const devido = linha.devidoCentavos;
  return (
    <div>
      <Text size="sm">{formatarMoeda(linha.valorPagoCentavos ?? linha.valorCentavos)}</Text>
      {devido !== null && devido > linha.valorCentavos && (
        <Text size="xs" c="red">
          Hoje: {formatarMoeda(devido)}
        </Text>
      )}
    </div>
  );
}

function Descricao({ linha }: { linha: LinhaCobranca }) {
  return (
    <Text size="xs" c="dimmed">
      {linha.descricao}
      {linha.donoDoDinheiro ? ` (${linha.donoDoDinheiro})` : ''}
    </Text>
  );
}

/**
 * Cobranças em tabela no computador e em cartões no celular.
 * `comAtraso` troca a coluna "Situação" por "Atraso" (dias).
 * `comAcoes` falso: só consulta, sem o botão "Receber" (área do professor).
 */
export function ListaCobrancas({
  cobrancas,
  comAtraso = false,
  comAcoes = true,
}: {
  cobrancas: LinhaCobranca[];
  comAtraso?: boolean;
  comAcoes?: boolean;
}) {
  return (
    <>
      <Paper withBorder visibleFrom="sm">
        <Table verticalSpacing="sm" horizontalSpacing="md">
          <TableThead>
            <TableTr>
              <TableTh>Aluno</TableTh>
              <TableTh>Vencimento</TableTh>
              <TableTh>Valor</TableTh>
              <TableTh>{comAtraso ? 'Atraso' : 'Situação'}</TableTh>
              <TableTh>Recebimento</TableTh>
            </TableTr>
          </TableThead>
          <TableTbody>
            {cobrancas.map((linha) => (
              <TableTr key={linha.id}>
                <TableTd>
                  <Text size="sm" fw={600}>
                    {linha.aluno}
                  </Text>
                  <Descricao linha={linha} />
                </TableTd>
                <TableTd>{formatarData(linha.vencimento)}</TableTd>
                <TableTd>
                  <Valor linha={linha} />
                </TableTd>
                <TableTd>
                  {comAtraso ? (
                    <Text size="sm" c="red">
                      {linha.diasDeAtraso} dia(s)
                    </Text>
                  ) : (
                    <StatusBadge situacao={linha.situacao} />
                  )}
                </TableTd>
                <TableTd>
                  <Recebimento linha={linha} comAcoes={comAcoes} />
                </TableTd>
              </TableTr>
            ))}
          </TableTbody>
        </Table>
      </Paper>

      <Stack gap="xs" hiddenFrom="sm">
        {cobrancas.map((linha) => (
          <Paper key={linha.id} withBorder p="sm">
            <Group justify="space-between" align="flex-start" wrap="nowrap">
              <div>
                <Text fw={700}>{linha.aluno}</Text>
                <Descricao linha={linha} />
              </div>
              <StatusBadge situacao={linha.situacao} />
            </Group>
            <Group justify="space-between" align="flex-end" mt="xs">
              <div>
                <Text size="xs" c="dimmed">
                  Vence {formatarData(linha.vencimento)}
                  {comAtraso ? `, ${linha.diasDeAtraso} dia(s) de atraso` : ''}
                </Text>
                <Valor linha={linha} />
              </div>
              <Recebimento linha={linha} comAcoes={comAcoes} />
            </Group>
          </Paper>
        ))}
      </Stack>
    </>
  );
}
