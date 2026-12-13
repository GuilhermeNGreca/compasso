'use client';

import {
  Badge,
  Button,
  Checkbox,
  Group,
  NativeSelect,
  Paper,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import { IconPlus } from '@tabler/icons-react';
import { useActionState, useEffect, useRef } from 'react';
import { useAvisoDoResultado } from '@/components/ui/useAvisoDoResultado';
import { ESTADO_INICIAL, type EstadoAcao } from '@/lib/acoes';
import { centavosParaTexto } from '@/lib/format';
import { salvarPlano } from '../matriculas.actions';

type Plano = {
  id: string;
  nome: string;
  valorCentavos: number;
  periodicidade: 'MENSAL' | 'TRIMESTRAL' | 'SEMESTRAL' | 'ANUAL';
  professorDonoId: string | null;
  donoDoDinheiro: string | null;
  ativo: boolean;
  matriculasAtivas: number;
};
type Independente = { id: string; nome: string };
type AcaoDoFormulario = (estado: EstadoAcao, dados: FormData) => Promise<EstadoAcao>;

const PERIODICIDADES = [
  { value: 'MENSAL', label: 'Mensal' },
  { value: 'TRIMESTRAL', label: 'Trimestral' },
  { value: 'SEMESTRAL', label: 'Semestral' },
  { value: 'ANUAL', label: 'Anual' },
];

/**
 * `independentes` vazio (null) = área do professor independente: os planos são todos dele,
 * então não aparece a escolha do dono do dinheiro.
 */
function FormularioPlano({
  plano,
  independentes,
  salvar,
}: {
  plano?: Plano;
  independentes: Independente[] | null;
  salvar: AcaoDoFormulario;
}) {
  const [estado, acao, enviando] = useActionState(salvar, ESTADO_INICIAL);
  useAvisoDoResultado(estado);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!plano && estado.sucesso) ref.current?.reset();
  }, [plano, estado]);

  return (
    <form action={acao} ref={ref}>
      {plano && <input type="hidden" name="planoId" value={plano.id} />}
      {/* O dono de um plano não muda: no plano existente ele vai num campo oculto */}
      {plano && <input type="hidden" name="professorDonoId" value={plano.professorDonoId ?? ''} />}
      <Group align="flex-end" gap="xs">
        <TextInput
          name="nome"
          label={plano ? 'Plano' : 'Novo plano'}
          placeholder="Ex.: Mensal 2x por semana"
          defaultValue={plano?.nome ?? ''}
          required
          style={{ flex: 2, minWidth: 180 }}
        />
        <TextInput
          name="valor"
          label="Valor (R$)"
          placeholder="160,00"
          inputMode="decimal"
          defaultValue={plano ? centavosParaTexto(plano.valorCentavos) : ''}
          required
          w={110}
        />
        <NativeSelect
          name="periodicidade"
          label="Cobrança"
          defaultValue={plano?.periodicidade ?? 'MENSAL'}
          data={PERIODICIDADES}
          w={130}
        />
        {independentes === null ? null : plano ? (
          <TextInput
            label="Dono do dinheiro"
            value={plano.donoDoDinheiro ?? 'Escola'}
            readOnly
            w={170}
          />
        ) : (
          <NativeSelect
            name="professorDonoId"
            label="Dono do dinheiro"
            data={[
              { value: '', label: 'Escola' },
              ...independentes.map((p) => ({ value: p.id, label: p.nome })),
            ]}
            w={170}
          />
        )}
        {plano && <Checkbox name="ativo" label="Ativo" defaultChecked={plano.ativo} mb={8} />}
        <Button
          type="submit"
          variant={plano ? 'default' : 'filled'}
          loading={enviando}
          leftSection={plano ? undefined : <IconPlus size={16} />}
        >
          {plano ? 'Salvar' : 'Criar'}
        </Button>
      </Group>
      {plano && (
        <Group gap="xs" mt={6}>
          <Text size="xs" c="dimmed">
            {plano.matriculasAtivas} matrícula(s) ativa(s) neste plano.
          </Text>
          {!plano.ativo && (
            <Badge color="gray" variant="light" tt="none" size="sm">
              Arquivado
            </Badge>
          )}
        </Group>
      )}
    </form>
  );
}

export function ListaPlanos({
  planos,
  independentes,
  salvar = salvarPlano,
}: {
  planos: Plano[];
  independentes: Independente[] | null;
  salvar?: AcaoDoFormulario;
}) {
  return (
    <Stack gap="md">
      <Text size="sm" c="dimmed" maw={640}>
        O valor do plano é copiado para a matrícula no momento em que ela é feita. Mudar o valor
        aqui vale só para matrículas novas e reativações.
      </Text>
      <Paper withBorder p="md">
        <FormularioPlano independentes={independentes} salvar={salvar} />
      </Paper>
      {planos.length === 0 && <Text c="dimmed">Nenhum plano ainda. Crie o primeiro acima.</Text>}
      {planos.length > 0 && (
        <Paper withBorder p="md">
          <Stack gap="lg">
            {planos.map((plano) => (
              <FormularioPlano
                key={plano.id}
                plano={plano}
                independentes={independentes}
                salvar={salvar}
              />
            ))}
          </Stack>
        </Paper>
      )}
    </Stack>
  );
}
