'use client';

import { Button, Group, SimpleGrid, Stack, TextInput } from '@mantine/core';
import { useActionState } from 'react';
import { useAvisoDoResultado } from '@/components/ui/useAvisoDoResultado';
import { ESTADO_INICIAL } from '@/lib/acoes';
import { formatarTelefone } from '@/lib/format';
import { salvarDadosEscola } from '../configuracoes.actions';

type DadosEscola = {
  nome: string;
  telefone: string | null;
  email: string | null;
  cidade: string | null;
  uf: string | null;
};

export function FormularioDadosEscola({ escola }: { escola: DadosEscola }) {
  const [estado, acao, enviando] = useActionState(salvarDadosEscola, ESTADO_INICIAL);
  useAvisoDoResultado(estado);

  return (
    <form action={acao}>
      <Stack gap="md" maw={560}>
        <TextInput name="nome" label="Nome da escola" defaultValue={escola.nome} required />
        <SimpleGrid cols={{ base: 1, sm: 2 }}>
          <TextInput
            name="telefone"
            label="Telefone"
            defaultValue={escola.telefone ? formatarTelefone(escola.telefone) : ''}
            placeholder="(41) 98765-4321"
          />
          <TextInput name="email" label="E-mail" type="email" defaultValue={escola.email ?? ''} />
        </SimpleGrid>
        <SimpleGrid cols={{ base: 1, sm: 2 }}>
          <TextInput name="cidade" label="Cidade" defaultValue={escola.cidade ?? ''} />
          <TextInput
            name="uf"
            label="Estado (UF)"
            defaultValue={escola.uf ?? ''}
            maxLength={2}
            placeholder="PR"
          />
        </SimpleGrid>
        <Group>
          <Button type="submit" loading={enviando}>
            Salvar dados
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
