import { Group, Paper, Text } from '@mantine/core';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { MensalidadeFicticia } from '@/lib/dados-ficticios';
import { formatarData, formatarMoeda } from '@/lib/format';

export function CartaoMensalidade({ mensalidade }: { mensalidade: MensalidadeFicticia }) {
  return (
    <Paper withBorder p="md">
      <Group justify="space-between" align="flex-start" wrap="nowrap">
        <div>
          <Text fw={700}>{mensalidade.descricao}</Text>
          <Text size="sm" c="dimmed">
            {mensalidade.aluno}, vence em {formatarData(mensalidade.vencimento)}
          </Text>
        </div>
        <StatusBadge status={mensalidade.status} />
      </Group>
      <Text fw={800} size="xl" mt="sm">
        {formatarMoeda(mensalidade.valorCentavos)}
      </Text>
    </Paper>
  );
}
