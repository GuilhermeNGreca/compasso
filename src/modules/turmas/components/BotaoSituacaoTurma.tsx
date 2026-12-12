'use client';

import { Button } from '@mantine/core';
import { useActionState } from 'react';
import { useAvisoDoResultado } from '@/components/ui/useAvisoDoResultado';
import { ESTADO_INICIAL } from '@/lib/acoes';
import { alterarSituacaoTurma } from '../turmas.actions';

export function BotaoSituacaoTurma({
  turma,
}: {
  turma: { id: string; nome: string; ativa: boolean };
}) {
  const [estado, acao, enviando] = useActionState(alterarSituacaoTurma, ESTADO_INICIAL);
  useAvisoDoResultado(estado);
  const arquivar = turma.ativa;

  return (
    <form
      action={acao}
      onSubmit={(evento) => {
        const mensagem = `Arquivar a turma ${turma.nome}? Ela sai das listas, mas pode ser reativada.`;
        if (arquivar && !window.confirm(mensagem)) evento.preventDefault();
      }}
    >
      <input type="hidden" name="turmaId" value={turma.id} />
      <input type="hidden" name="acao" value={arquivar ? 'arquivar' : 'reativar'} />
      <Button
        type="submit"
        size="xs"
        variant={arquivar ? 'light' : 'filled'}
        color={arquivar ? 'red' : 'green'}
        loading={enviando}
      >
        {arquivar ? 'Arquivar turma' : 'Reativar turma'}
      </Button>
    </form>
  );
}
