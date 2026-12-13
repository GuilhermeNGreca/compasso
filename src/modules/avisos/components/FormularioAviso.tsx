'use client';

import { Button, NativeSelect, Stack, Textarea, TextInput } from '@mantine/core';
import { useActionState, useEffect, useRef } from 'react';
import { useAvisoDoResultado } from '@/components/ui/useAvisoDoResultado';
import { ESTADO_INICIAL, type EstadoAcao } from '@/lib/acoes';

/** `escolaToda`: mostra a opção "Escola toda" (só a gestão da escola). */
export function FormularioAviso({
  turmas,
  escolaToda,
  publicar,
}: {
  turmas: { id: string; nome: string }[];
  escolaToda: boolean;
  publicar: (estado: EstadoAcao, dados: FormData) => Promise<EstadoAcao>;
}) {
  const [estado, acao, enviando] = useActionState(publicar, ESTADO_INICIAL);
  useAvisoDoResultado(estado);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (estado.sucesso) ref.current?.reset();
  }, [estado]);

  return (
    <form action={acao} ref={ref}>
      <Stack gap="sm">
        <NativeSelect
          name="turmaId"
          label="Para quem"
          data={[
            ...(escolaToda ? [{ value: '', label: 'Escola toda' }] : []),
            ...turmas.map((t) => ({ value: t.id, label: `Turma ${t.nome}` })),
          ]}
        />
        <TextInput name="titulo" label="Título" required maxLength={80} />
        <Textarea name="mensagem" label="Mensagem" required autosize minRows={3} maxLength={1000} />
        <div>
          <Button type="submit" loading={enviando}>
            Publicar aviso
          </Button>
        </div>
      </Stack>
    </form>
  );
}
