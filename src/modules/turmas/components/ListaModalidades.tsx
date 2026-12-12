'use client';

import { Button, Group, NumberInput, Paper, Stack, Text, TextInput, Title } from '@mantine/core';
import { IconPlus } from '@tabler/icons-react';
import { useActionState, useEffect, useRef } from 'react';
import { useAvisoDoResultado } from '@/components/ui/useAvisoDoResultado';
import { ESTADO_INICIAL } from '@/lib/acoes';
import { salvarModalidade, salvarNivel } from '../modalidades.actions';

type Nivel = { id: string; nome: string; ordem: number };
type Modalidade = { id: string; nome: string; descricao: string | null; niveis: Nivel[] };

/** Formulário que se limpa depois de criar (para os campos de "novo"). */
function useLimparAoCriar(sucesso: string | null) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (sucesso) ref.current?.reset();
  }, [sucesso]);
  return ref;
}

function FormularioModalidade({ modalidade }: { modalidade?: Modalidade }) {
  const [estado, acao, enviando] = useActionState(salvarModalidade, ESTADO_INICIAL);
  useAvisoDoResultado(estado);
  const ref = useLimparAoCriar(modalidade ? null : estado.sucesso);

  return (
    <form action={acao} ref={ref}>
      {modalidade && <input type="hidden" name="modalidadeId" value={modalidade.id} />}
      <Group align="flex-end" gap="xs">
        <TextInput
          name="nome"
          label={modalidade ? 'Modalidade' : 'Nova modalidade'}
          placeholder="Ex.: Ballet"
          defaultValue={modalidade?.nome ?? ''}
          required
          style={{ flex: 1, minWidth: 160 }}
        />
        <TextInput
          name="descricao"
          label="Descrição (opcional)"
          defaultValue={modalidade?.descricao ?? ''}
          style={{ flex: 2, minWidth: 160 }}
        />
        <Button
          type="submit"
          variant={modalidade ? 'default' : 'filled'}
          loading={enviando}
          leftSection={modalidade ? undefined : <IconPlus size={16} />}
        >
          {modalidade ? 'Salvar' : 'Criar'}
        </Button>
      </Group>
    </form>
  );
}

function FormularioNivel({ modalidadeId, nivel }: { modalidadeId: string; nivel?: Nivel }) {
  const [estado, acao, enviando] = useActionState(salvarNivel, ESTADO_INICIAL);
  useAvisoDoResultado(estado);
  const ref = useLimparAoCriar(nivel ? null : estado.sucesso);

  return (
    <form action={acao} ref={ref}>
      {nivel ? (
        <input type="hidden" name="nivelId" value={nivel.id} />
      ) : (
        <input type="hidden" name="modalidadeId" value={modalidadeId} />
      )}
      <Group gap="xs" wrap="nowrap">
        <NumberInput
          name="ordem"
          aria-label="Ordem do nível"
          defaultValue={nivel?.ordem ?? ''}
          placeholder="Ordem"
          min={0}
          allowDecimal={false}
          allowNegative={false}
          w={80}
          size="xs"
        />
        <TextInput
          name="nome"
          aria-label="Nome do nível"
          placeholder={nivel ? undefined : 'Novo nível, ex.: Iniciante'}
          defaultValue={nivel?.nome ?? ''}
          required
          size="xs"
          style={{ flex: 1 }}
        />
        <Button type="submit" size="xs" variant={nivel ? 'default' : 'light'} loading={enviando}>
          {nivel ? 'Salvar' : 'Adicionar'}
        </Button>
      </Group>
    </form>
  );
}

export function ListaModalidades({ modalidades }: { modalidades: Modalidade[] }) {
  return (
    <Stack gap="md">
      <Paper withBorder p="md">
        <FormularioModalidade />
      </Paper>

      {modalidades.length === 0 && (
        <Text c="dimmed">
          Nenhuma modalidade ainda. Crie a primeira acima, por exemplo, Ballet.
        </Text>
      )}

      {modalidades.map((modalidade) => (
        <Paper key={modalidade.id} withBorder p="md">
          <Stack gap="sm">
            <FormularioModalidade modalidade={modalidade} />
            <Title order={5} mt="xs">
              Níveis
            </Title>
            <Text size="xs" c="dimmed" mt={-8}>
              A ordem define a sequência, do mais básico ao mais avançado.
            </Text>
            {modalidade.niveis.map((nivel) => (
              <FormularioNivel key={nivel.id} modalidadeId={modalidade.id} nivel={nivel} />
            ))}
            <FormularioNivel modalidadeId={modalidade.id} />
          </Stack>
        </Paper>
      ))}
    </Stack>
  );
}
