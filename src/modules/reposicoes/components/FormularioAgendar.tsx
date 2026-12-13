'use client';

import { Alert, Button, NativeSelect, Stack } from '@mantine/core';
import { useActionState } from 'react';
import { ESTADO_INICIAL } from '@/lib/acoes';
import { agendar } from '../reposicoes.actions';

/** `opcoes`: cada item é uma aula possível ("<turmaId>|<data>") já com o texto pronto. */
export function FormularioAgendar({
  reposicaoId,
  opcoes,
}: {
  reposicaoId: string;
  opcoes: { value: string; label: string }[];
}) {
  const [estado, acao, enviando] = useActionState(agendar, ESTADO_INICIAL);
  return (
    <form action={acao}>
      <input type="hidden" name="reposicaoId" value={reposicaoId} />
      <Stack gap="sm" maw={480}>
        {estado.erro && (
          <Alert color="red" variant="light">
            {estado.erro}
          </Alert>
        )}
        <NativeSelect
          name="opcao"
          label="Turma e dia da reposição"
          data={[{ value: '', label: 'Escolha uma aula' }, ...opcoes]}
          required
        />
        <div>
          <Button type="submit" loading={enviando}>
            Agendar reposição
          </Button>
        </div>
      </Stack>
    </form>
  );
}
