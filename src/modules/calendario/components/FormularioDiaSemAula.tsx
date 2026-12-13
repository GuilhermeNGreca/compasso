'use client';

import { Button, Group, NativeSelect, TextInput } from '@mantine/core';
import { useActionState, useEffect, useRef } from 'react';
import { useAvisoDoResultado } from '@/components/ui/useAvisoDoResultado';
import { ESTADO_INICIAL } from '@/lib/acoes';
import { adicionarDia } from '@/modules/reposicoes/reposicoes.actions';

export function FormularioDiaSemAula({ hoje }: { hoje: string }) {
  const [estado, acao, enviando] = useActionState(adicionarDia, ESTADO_INICIAL);
  useAvisoDoResultado(estado);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (estado.sucesso) ref.current?.reset();
  }, [estado]);

  return (
    <form action={acao} ref={ref}>
      <Group align="flex-end" gap="xs">
        <TextInput type="date" name="data" label="Data" min={hoje} required w={160} />
        <NativeSelect
          name="tipo"
          label="Tipo"
          data={[
            { value: 'FERIADO', label: 'Feriado' },
            { value: 'RECESSO', label: 'Recesso' },
            { value: 'OUTRO', label: 'Outro motivo' },
          ]}
          w={150}
        />
        <TextInput name="descricao" label="Descrição" placeholder="Ex.: Natal" w={200} />
        <Button type="submit" loading={enviando}>
          Adicionar
        </Button>
      </Group>
    </form>
  );
}
