import { Button, Group, Paper, Text, Tooltip } from '@mantine/core';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatarData, formatarMoeda } from '@/lib/format';
import type { MensalidadePortal } from '../financeiro.service';

export function CartaoMensalidade({ mensalidade }: { mensalidade: MensalidadePortal }) {
  const emAberto = mensalidade.situacao !== 'PAGA';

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
      <Group justify="space-between" align="center" mt="sm">
        <Text fw={800} size="xl">
          {formatarMoeda(mensalidade.valorCentavos)}
        </Text>
        {emAberto && (
          <Tooltip label="O pagamento pelo portal chega em breve">
            {/* O span deixa a dica aparecer mesmo com o botão desabilitado */}
            <span>
              <Button size="sm" disabled>
                Pagar (em breve)
              </Button>
            </span>
          </Tooltip>
        )}
      </Group>
    </Paper>
  );
}
