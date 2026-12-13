'use client';

import { Button, Group, NumberInput, Paper, Stack, Switch, Text, Title } from '@mantine/core';
import { useActionState, useState } from 'react';
import { useAvisoDoResultado } from '@/components/ui/useAvisoDoResultado';
import { ESTADO_INICIAL, type EstadoAcao } from '@/lib/acoes';
import { salvarRegras } from '../configuracoes.actions';

type Regras = {
  multaAtiva: boolean;
  multaPercentual: number;
  jurosAtivo: boolean;
  jurosPercentualMes: number;
  reposicaoPrazoDias: number;
  reposicaoLimiteMes: number;
  reposicaoEmDiaSemAula: boolean;
};

/** Regras da escola ou, na área do professor, as regras próprias do independente. */
export function FormularioRegras({
  regras,
  salvar = salvarRegras,
  explicacaoMulta = 'Multa e juros são opcionais. Valem para a escola e para os professores contratados.',
}: {
  regras: Regras;
  salvar?: (estado: EstadoAcao, dados: FormData) => Promise<EstadoAcao>;
  explicacaoMulta?: string;
}) {
  const [estado, acao, enviando] = useActionState(salvar, ESTADO_INICIAL);
  useAvisoDoResultado(estado);
  const [multaAtiva, setMultaAtiva] = useState(regras.multaAtiva);
  const [jurosAtivo, setJurosAtivo] = useState(regras.jurosAtivo);

  return (
    <form action={acao}>
      <Stack gap="lg" maw={560}>
        <Paper withBorder p="md">
          <Title order={4}>Mensalidades em atraso</Title>
          <Text size="sm" c="dimmed" mb="md">
            {explicacaoMulta}
          </Text>
          <Stack gap="sm">
            <Group justify="space-between" wrap="nowrap">
              <Switch
                name="multaAtiva"
                label="Cobrar multa"
                checked={multaAtiva}
                onChange={(e) => setMultaAtiva(e.currentTarget.checked)}
              />
              <NumberInput
                name="multaPercentual"
                aria-label="Multa em %"
                suffix="%"
                defaultValue={regras.multaPercentual}
                min={0}
                max={100}
                allowDecimal={false}
                allowNegative={false}
                disabled={!multaAtiva}
                w={100}
              />
            </Group>
            <Group justify="space-between" wrap="nowrap">
              <Switch
                name="jurosAtivo"
                label="Cobrar juros ao mês"
                checked={jurosAtivo}
                onChange={(e) => setJurosAtivo(e.currentTarget.checked)}
              />
              <NumberInput
                name="jurosPercentualMes"
                aria-label="Juros ao mês em %"
                suffix="%"
                defaultValue={regras.jurosPercentualMes}
                min={0}
                max={100}
                allowDecimal={false}
                allowNegative={false}
                disabled={!jurosAtivo}
                w={100}
              />
            </Group>
          </Stack>
        </Paper>

        <Paper withBorder p="md">
          <Title order={4}>Reposição de aulas</Title>
          <Text size="sm" c="dimmed" mb="md">
            Cada falta registrada na chamada gera um crédito para repor a aula.
          </Text>
          <Stack gap="sm">
            <NumberInput
              name="reposicaoPrazoDias"
              label="Validade do crédito (dias)"
              defaultValue={regras.reposicaoPrazoDias}
              min={1}
              max={365}
              allowDecimal={false}
              allowNegative={false}
              w={220}
            />
            <NumberInput
              name="reposicaoLimiteMes"
              label="Reposições por mês, por aluno"
              defaultValue={regras.reposicaoLimiteMes}
              min={0}
              max={31}
              allowDecimal={false}
              allowNegative={false}
              w={220}
            />
            <Switch
              name="reposicaoEmDiaSemAula"
              label="Feriado ou recesso também gera crédito"
              defaultChecked={regras.reposicaoEmDiaSemAula}
            />
          </Stack>
        </Paper>

        <Group>
          <Button type="submit" loading={enviando}>
            Salvar regras
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
