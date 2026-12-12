'use client';

import { Button, Group, NumberInput, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useActionState, useEffect } from 'react';
import {
  alterarLimiteEscola,
  alterarStatusEscola,
  type EstadoAcaoAdmin,
} from '../plataforma.actions';

const estadoInicial: EstadoAcaoAdmin = { erro: null, sucesso: null };

/** Mostra uma notificação quando a ação termina. */
function useAvisoDoResultado(estado: EstadoAcaoAdmin) {
  useEffect(() => {
    if (estado.erro) notifications.show({ color: 'red', message: estado.erro });
    if (estado.sucesso) notifications.show({ color: 'green', message: estado.sucesso });
  }, [estado]);
}

type EscolaLinha = {
  id: string;
  nome: string;
  status: 'ATIVA' | 'BLOQUEADA';
  independentesUsados: number;
  limiteIndependentes: number;
};

export function BotaoStatusEscola({ escola }: { escola: EscolaLinha }) {
  const [estado, acao, enviando] = useActionState(alterarStatusEscola, estadoInicial);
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
  const [estado, acao, enviando] = useActionState(alterarLimiteEscola, estadoInicial);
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
