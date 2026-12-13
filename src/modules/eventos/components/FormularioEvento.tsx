'use client';

import { Alert, Button, SimpleGrid, Stack, Textarea, TextInput } from '@mantine/core';
import { useActionState } from 'react';
import { useAvisoDoResultado } from '@/components/ui/useAvisoDoResultado';
import { ESTADO_INICIAL } from '@/lib/acoes';
import { centavosParaTexto } from '@/lib/format';
import { salvarEvento } from '../eventos.actions';
import type { LinhaEvento } from '../eventos.service';

/** Novo evento (sem `evento`) ou edição. `area` diz se é o painel ou o professor. */
export function FormularioEvento({
  area,
  evento,
  cobrancaTravada = false,
}: {
  area: 'painel' | 'professor';
  evento?: LinhaEvento;
  /** Já há participantes num evento pago: valor e vencimento não mudam */
  cobrancaTravada?: boolean;
}) {
  const [estado, acao, enviando] = useActionState(salvarEvento, ESTADO_INICIAL);
  useAvisoDoResultado(estado);

  return (
    <form action={acao}>
      <input type="hidden" name="area" value={area} />
      {evento && <input type="hidden" name="eventoId" value={evento.id} />}
      <Stack gap="sm">
        {estado.erro && (
          <Alert color="red" variant="light">
            {estado.erro}
          </Alert>
        )}
        <TextInput
          name="nome"
          label="Nome"
          placeholder="Ex.: Espetáculo de fim de ano"
          required
          defaultValue={evento?.nome}
        />
        <SimpleGrid cols={2}>
          <TextInput name="data" label="Data" type="date" required defaultValue={evento?.data} />
          <TextInput name="hora" label="Horário" type="time" required defaultValue={evento?.hora} />
        </SimpleGrid>
        <TextInput name="local" label="Local" defaultValue={evento?.local ?? ''} />
        <Textarea
          name="descricao"
          label="Descrição"
          autosize
          minRows={2}
          defaultValue={evento?.descricao ?? ''}
        />
        <SimpleGrid cols={2}>
          <TextInput
            name="valor"
            label="Valor por aluno (R$)"
            description="Vazio = gratuito"
            placeholder="80,00"
            inputMode="decimal"
            defaultValue={
              evento && evento.valorCentavos > 0 ? centavosParaTexto(evento.valorCentavos) : ''
            }
            readOnly={cobrancaTravada}
          />
          <TextInput
            name="vencimento"
            label="Vencimento"
            description="Da cobrança do evento"
            type="date"
            defaultValue={evento?.vencimento ?? ''}
            readOnly={cobrancaTravada}
          />
        </SimpleGrid>
        <div>
          <Button type="submit" loading={enviando}>
            {evento ? 'Salvar evento' : 'Criar evento'}
          </Button>
        </div>
      </Stack>
    </form>
  );
}
