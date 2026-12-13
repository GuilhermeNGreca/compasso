'use client';

import { Button, Group, NativeSelect } from '@mantine/core';
import { useActionState } from 'react';
import { useAvisoDoResultado } from '@/components/ui/useAvisoDoResultado';
import { ESTADO_INICIAL } from '@/lib/acoes';
import { cancelar, mudarParticipantes } from '../eventos.actions';

/**
 * Botões dos eventos: adicionar aluno ou turma (com lista para escolher),
 * remover participante e cancelar o evento.
 */
export function AcaoEvento({
  area,
  eventoId,
  acao,
  rotulo,
  alvoId,
  opcoes,
  rotuloLista,
  confirmar,
  variante = 'filled',
  cor,
}: {
  area: 'painel' | 'professor';
  eventoId: string;
  acao: 'adicionar' | 'turma' | 'remover' | 'cancelar';
  rotulo: string;
  alvoId?: string;
  opcoes?: { id: string; nome: string }[];
  rotuloLista?: string;
  confirmar?: string;
  variante?: 'filled' | 'light' | 'default' | 'subtle';
  cor?: string;
}) {
  const [estado, enviar, enviando] = useActionState(
    acao === 'cancelar' ? cancelar : mudarParticipantes,
    ESTADO_INICIAL,
  );
  useAvisoDoResultado(estado);

  return (
    <form
      action={enviar}
      onSubmit={(evento) => {
        if (confirmar && !window.confirm(confirmar)) evento.preventDefault();
      }}
    >
      <input type="hidden" name="area" value={area} />
      <input type="hidden" name="eventoId" value={eventoId} />
      <input type="hidden" name="acao" value={acao} />
      {alvoId && <input type="hidden" name="alvoId" value={alvoId} />}
      <Group gap="xs" align="flex-end" wrap="nowrap">
        {opcoes && (
          <NativeSelect
            name="alvoId"
            label={rotuloLista}
            data={[
              { value: '', label: 'Escolha' },
              ...opcoes.map((o) => ({ value: o.id, label: o.nome })),
            ]}
            style={{ flex: 1 }}
          />
        )}
        <Button
          type="submit"
          size={opcoes ? 'sm' : 'xs'}
          variant={variante}
          color={cor}
          loading={enviando}
        >
          {rotulo}
        </Button>
      </Group>
    </form>
  );
}
