'use client';

import { Button, Group, NativeSelect, Paper, TextInput } from '@mantine/core';
import { IconPlus } from '@tabler/icons-react';
import { useActionState, useEffect, useRef } from 'react';
import { useAvisoDoResultado } from '@/components/ui/useAvisoDoResultado';
import { ESTADO_INICIAL, type EstadoAcao } from '@/lib/acoes';
import { lancarDespesa } from '../financeiro.actions';

const CATEGORIAS = [
  'Aluguel',
  'Figurino',
  'Local e som',
  'Salários',
  'Contas (luz, água, internet)',
  'Material',
  'Manutenção',
  'Marketing',
  'Impostos',
  'Outros',
];

/** Lança uma despesa da escola ou, na área do professor, do independente. */
export function FormularioDespesa({
  hoje,
  lancar = lancarDespesa,
  ocultos = {},
}: {
  hoje: string;
  lancar?: (estado: EstadoAcao, dados: FormData) => Promise<EstadoAcao>;
  /** Campos escondidos enviados junto (ex.: o evento da despesa) */
  ocultos?: Record<string, string>;
}) {
  const [estado, acao, enviando] = useActionState(lancar, ESTADO_INICIAL);
  useAvisoDoResultado(estado);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (estado.sucesso) ref.current?.reset();
  }, [estado]);

  return (
    <Paper withBorder p="md">
      <form action={acao} ref={ref}>
        {Object.entries(ocultos).map(([nome, valor]) => (
          <input key={nome} type="hidden" name={nome} value={valor} />
        ))}
        <Group align="flex-end" gap="xs">
          <TextInput
            name="descricao"
            label="Nova despesa"
            placeholder="Ex.: Aluguel de dezembro"
            required
            style={{ flex: 2, minWidth: 180 }}
          />
          <NativeSelect name="categoria" label="Categoria" data={CATEGORIAS} w={190} />
          <TextInput
            name="valor"
            label="Valor (R$)"
            placeholder="350,00"
            inputMode="decimal"
            required
            w={110}
          />
          <TextInput name="data" label="Data" type="date" defaultValue={hoje} required w={150} />
          <Button type="submit" loading={enviando} leftSection={<IconPlus size={16} />}>
            Lançar
          </Button>
        </Group>
      </form>
    </Paper>
  );
}
