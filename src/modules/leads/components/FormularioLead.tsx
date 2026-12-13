'use client';

import { Alert, Button, NativeSelect, SimpleGrid, Stack, Textarea, TextInput } from '@mantine/core';
import { useActionState } from 'react';
import { useAvisoDoResultado } from '@/components/ui/useAvisoDoResultado';
import { ESTADO_INICIAL, type EstadoAcao } from '@/lib/acoes';
import { formatarTelefone } from '@/lib/format';
import { ORIGENS } from '../leads.schemas';

type Lead = {
  id: string;
  nome: string;
  telefone: string | null;
  email: string | null;
  modalidadeInteresse: string | null;
  origem: string | null;
  observacoes: string | null;
};

/** Cadastro rápido de interessado (sem `lead`) ou edição dos dados (com `lead`). */
export function FormularioLead({
  lead,
  modalidades,
  salvar,
}: {
  lead?: Lead;
  modalidades: string[];
  salvar: (estado: EstadoAcao, dados: FormData) => Promise<EstadoAcao>;
}) {
  const [estado, acao, enviando] = useActionState(salvar, ESTADO_INICIAL);
  useAvisoDoResultado(estado);
  // Mantém na lista uma modalidade antiga que não existe mais na escola
  const opcoesModalidade = [...new Set([...modalidades, lead?.modalidadeInteresse ?? ''])].filter(
    Boolean,
  );
  const opcoesOrigem = [...new Set([...ORIGENS, lead?.origem ?? ''])].filter(Boolean);

  return (
    <form action={acao}>
      {lead && <input type="hidden" name="leadId" value={lead.id} />}
      <Stack gap="sm">
        {estado.erro && (
          <Alert color="red" variant="light">
            {estado.erro}
          </Alert>
        )}
        <TextInput name="nome" label="Nome" required defaultValue={lead?.nome} />
        <SimpleGrid cols={{ base: 1, sm: 2 }}>
          <TextInput
            name="telefone"
            label="Telefone"
            placeholder="(41) 98765-4321"
            defaultValue={lead?.telefone ? formatarTelefone(lead.telefone) : ''}
          />
          <TextInput name="email" label="E-mail" type="email" defaultValue={lead?.email ?? ''} />
        </SimpleGrid>
        <SimpleGrid cols={{ base: 1, sm: 2 }}>
          <NativeSelect
            name="modalidadeInteresse"
            label="Interesse"
            defaultValue={lead?.modalidadeInteresse ?? ''}
            data={[{ value: '', label: 'Não sabe ainda' }, ...opcoesModalidade]}
          />
          <NativeSelect
            name="origem"
            label="Como conheceu a escola"
            defaultValue={lead?.origem ?? ''}
            data={[{ value: '', label: 'Não informado' }, ...opcoesOrigem]}
          />
        </SimpleGrid>
        <Textarea
          name="observacoes"
          label="Observações"
          autosize
          minRows={2}
          defaultValue={lead?.observacoes ?? ''}
        />
        <div>
          <Button type="submit" loading={enviando}>
            {lead ? 'Salvar dados' : 'Cadastrar interessado'}
          </Button>
        </div>
      </Stack>
    </form>
  );
}
