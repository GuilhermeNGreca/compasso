'use client';

import { Button, Group, NumberInput, Text } from '@mantine/core';
import { useActionState } from 'react';
import { useAvisoDoResultado } from '@/components/ui/useAvisoDoResultado';
import { ESTADO_INICIAL } from '@/lib/acoes';
import { alterarLimiteEscola, alterarStatusEscola } from '../plataforma.actions';

type EscolaLinha = {
  id: string;
  nome: string;
  status: 'ATIVA' | 'BLOQUEADA';
  independentesUsados: number;
  limiteIndependentes: number;
};

export function BotaoStatusEscola({ escola }: { escola: EscolaLinha }) {
  const [estado, acao, enviando] = useActionState(alterarStatusEscola, ESTADO_INICIAL);
  useAvisoDoResultado(estado);

  const bloquear = escola.status === 'ATIVA';

  return (
    <form
      action={acao}
      onSubmit={(evento) => {
        const mensagem = `Bloquear "${escola.nome}"? Ninguém da escola conseguirá entrar até ela ser ativada de novo.`;
        if (bloquear && !window.confirm(mensagem)) evento.preventDefault();
      }}
    >
      <input type="hidden" name="escolaId" value={escola.id} />
      <input type="hidden" name="status" value={bloquear ? 'BLOQUEADA' : 'ATIVA'} />
      <Button
        type="submit"
        size="xs"
        variant={bloquear ? 'light' : 'filled'}
        color={bloquear ? 'red' : 'green'}
        loading={enviando}
      >
        {bloquear ? 'Bloquear' : 'Ativar'}
      </Button>
    </form>
  );
}

export function FormularioLimite({ escola }: { escola: EscolaLinha }) {
  const [estado, acao, enviando] = useActionState(alterarLimiteEscola, ESTADO_INICIAL);
  useAvisoDoResultado(estado);

  return (
    <form action={acao}>
      <input type="hidden" name="escolaId" value={escola.id} />
      <Group gap="xs" wrap="nowrap">
        <Text size="sm" style={{ whiteSpace: 'nowrap' }}>
          {escola.independentesUsados} de
        </Text>
        <NumberInput
          name="limite"
          defaultValue={escola.limiteIndependentes}
          min={escola.independentesUsados}
          max={100}
          allowDecimal={false}
          allowNegative={false}
          size="xs"
          w={72}
          aria-label={`Limite de professores independentes de ${escola.nome}`}
        />
        <Button type="submit" size="xs" variant="default" loading={enviando}>
          Salvar
        </Button>
      </Group>
    </form>
  );
}
