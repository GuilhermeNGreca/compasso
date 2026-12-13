'use client';

import {
  Button,
  CopyButton,
  Group,
  NativeSelect,
  Paper,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { useActionState } from 'react';
import { useAvisoDoResultado } from '@/components/ui/useAvisoDoResultado';
import { ESTADO_INICIAL } from '@/lib/acoes';
import { formatarMoeda } from '@/lib/format';
import { darBaixa, gerarLinkDePagamento, type EstadoLink } from '../financeiro.actions';

const FORMAS = [
  { value: 'DINHEIRO', label: 'Dinheiro' },
  { value: 'PIX', label: 'Pix' },
  { value: 'CARTAO', label: 'Cartão' },
  { value: 'BOLETO', label: 'Boleto' },
];

function FormularioBaixa({
  cobrancaId,
  devidoCentavos,
}: {
  cobrancaId: string;
  devidoCentavos: number;
}) {
  const [estado, acao, enviando] = useActionState(darBaixa, ESTADO_INICIAL);
  useAvisoDoResultado(estado);

  return (
    <form action={acao}>
      <input type="hidden" name="cobrancaId" value={cobrancaId} />
      <Stack gap="xs">
        <div>
          <Text fw={700}>Registrar pagamento recebido pela escola</Text>
          <Text size="sm" c="dimmed">
            Dinheiro, Pix direto na conta, maquininha... A cobrança fica paga com o valor de hoje,{' '}
            {formatarMoeda(devidoCentavos)}.
          </Text>
        </div>
        {estado.erro && (
          <Text size="sm" c="red">
            {estado.erro}
          </Text>
        )}
        <Group gap="xs" align="flex-end">
          <NativeSelect name="metodo" label="Forma de pagamento" data={FORMAS} w={200} />
          <Button type="submit" color="green" loading={enviando}>
            Registrar pagamento
          </Button>
        </Group>
      </Stack>
    </form>
  );
}

const LINK_INICIAL: EstadoLink = { ...ESTADO_INICIAL, link: null };

function FormularioLink({ cobrancaId, link }: { cobrancaId: string; link: string | null }) {
  const [estado, acao, enviando] = useActionState(gerarLinkDePagamento, LINK_INICIAL);
  const endereco = estado.link ?? link;

  return (
    <Stack gap="xs">
      <div>
        <Text fw={700}>Link de pagamento</Text>
        <Text size="sm" c="dimmed">
          Envie ao aluno ou responsável. Quando ele pagar, a baixa é automática.
        </Text>
      </div>
      {endereco ? (
        <Group gap="xs" align="flex-end" wrap="nowrap">
          <TextInput aria-label="Link de pagamento" value={endereco} readOnly style={{ flex: 1 }} />
          <CopyButton value={endereco}>
            {({ copied, copy }) => (
              <Button variant="light" onClick={copy}>
                {copied ? 'Copiado' : 'Copiar'}
              </Button>
            )}
          </CopyButton>
        </Group>
      ) : (
        <form action={acao}>
          <input type="hidden" name="cobrancaId" value={cobrancaId} />
          {estado.erro && (
            <Text size="sm" c="red" mb={4}>
              {estado.erro}
            </Text>
          )}
          <Button type="submit" variant="default" loading={enviando}>
            Gerar link de pagamento
          </Button>
        </form>
      )}
    </Stack>
  );
}

/** Formas de receber uma cobrança em aberto. */
export function AcoesCobranca({
  cobrancaId,
  devidoCentavos,
  linkPagamento,
}: {
  cobrancaId: string;
  devidoCentavos: number;
  linkPagamento: string | null;
}) {
  return (
    <Paper withBorder p="md">
      <Title order={4} mb="md">
        Receber
      </Title>
      <Stack gap="lg">
        <FormularioLink cobrancaId={cobrancaId} link={linkPagamento} />
        <FormularioBaixa cobrancaId={cobrancaId} devidoCentavos={devidoCentavos} />
      </Stack>
    </Paper>
  );
}
