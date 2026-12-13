'use client';

import { Button } from '@mantine/core';
import { IconRefresh } from '@tabler/icons-react';
import { useActionState } from 'react';
import { useAvisoDoResultado } from '@/components/ui/useAvisoDoResultado';
import { ESTADO_INICIAL } from '@/lib/acoes';
import { gerarMensalidadesDoMes } from '../financeiro.actions';

/** Gera agora as mensalidades do mês (a tarefa diária faz isso sozinha; aqui é para não esperar). */
export function BotaoGerarMensalidades({ mes }: { mes: string }) {
  const [estado, acao, enviando] = useActionState(gerarMensalidadesDoMes, ESTADO_INICIAL);
  useAvisoDoResultado(estado);
  return (
    <form action={acao}>
      <input type="hidden" name="mes" value={mes} />
      <Button
        type="submit"
        variant="default"
        leftSection={<IconRefresh size={16} />}
        loading={enviando}
      >
        Gerar mensalidades
      </Button>
    </form>
  );
}
