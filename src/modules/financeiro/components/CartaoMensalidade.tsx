import { Group, Paper, Text } from '@mantine/core';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatarData, formatarMoeda } from '@/lib/format';
import type { MensalidadePortal } from '../financeiro.service';
import { BotaoPagar } from './BotaoPagar';

export function CartaoMensalidade({ mensalidade }: { mensalidade: MensalidadePortal }) {
  const devido = mensalidade.devidoCentavos;
  const comEncargos = devido !== null && devido > mensalidade.valorCentavos;

  return (
    <Paper withBorder p="md">
      <Group justify="space-between" align="flex-start" wrap="nowrap">
        <div>
          <Text fw={700}>{mensalidade.descricao}</Text>
          <Text size="sm" c="dimmed">
            {mensalidade.aluno}, vence em {formatarData(mensalidade.vencimento)}
          </Text>
        </div>
        <StatusBadge situacao={mensalidade.situacao} />
      </Group>
      <Group justify="space-between" align="center" mt="sm" wrap="nowrap">
        <div>
          <Text fw={800} size="xl">
            {formatarMoeda(devido ?? mensalidade.valorCentavos)}
          </Text>
          {comEncargos && (
            <Text size="xs" c="dimmed">
              {formatarMoeda(mensalidade.valorCentavos)} + multa e juros por atraso
            </Text>
          )}
        </div>
        {devido !== null && <BotaoPagar cobrancaId={mensalidade.id} valorCentavos={devido} />}
      </Group>
    </Paper>
  );
}
