'use client';

import { Button, Group, NativeSelect, Paper, Stack, Text, TextInput, Title } from '@mantine/core';
import Link from 'next/link';
import { useActionState, type ReactNode } from 'react';
import { useAvisoDoResultado } from '@/components/ui/useAvisoDoResultado';
import { ESTADO_INICIAL } from '@/lib/acoes';
import { mudarMatricula } from '../matriculas.actions';

type Matricula = {
  id: string;
  status: 'ATIVA' | 'TRANCADA' | 'CANCELADA';
  turma: { id: string; nome: string };
  reativadaEmId: string | null;
};
type Turma = { id: string; nome: string; vagas: number };

/** Um formulário pequeno por ação (trancar, trocar, cancelar...). */
function FormAcao({
  matriculaId,
  acao,
  titulo,
  explicacao,
  confirmar,
  children,
  botao,
  cor,
}: {
  matriculaId: string;
  acao: string;
  titulo: string;
  explicacao: string;
  confirmar?: string;
  children?: ReactNode;
  botao: string;
  cor?: string;
}) {
  const [estado, enviar, enviando] = useActionState(mudarMatricula, ESTADO_INICIAL);
  useAvisoDoResultado(estado);

  return (
    <form
      action={enviar}
      onSubmit={(evento) => {
        if (confirmar && !window.confirm(confirmar)) evento.preventDefault();
      }}
    >
      <input type="hidden" name="matriculaId" value={matriculaId} />
      <input type="hidden" name="acao" value={acao} />
      <Stack gap="xs">
        <div>
          <Text fw={700}>{titulo}</Text>
          <Text size="sm" c="dimmed">
            {explicacao}
          </Text>
        </div>
        {estado.erro && (
          <Text size="sm" c="red">
            {estado.erro}
          </Text>
        )}
        <Group align="flex-end" gap="xs">
          {children}
          <Button type="submit" variant="light" color={cor} loading={enviando}>
            {botao}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}

const campoMotivo = (
  <TextInput name="motivo" label="Motivo (opcional)" style={{ flex: 1, minWidth: 180 }} />
);

export function AcoesMatricula({ matricula, turmas }: { matricula: Matricula; turmas: Turma[] }) {
  if (matricula.status === 'CANCELADA') {
    return (
      <Paper withBorder p="md">
        <Title order={4} mb="xs">
          Reativar
        </Title>
        {matricula.reativadaEmId ? (
          <Text size="sm">
            Esta matrícula já foi reativada.{' '}
            <Link href={`/painel/matriculas/${matricula.reativadaEmId}`}>Ver a matrícula nova</Link>
          </Text>
        ) : (
          <Stack gap="xs" align="flex-start">
            <Text size="sm" c="dimmed">
              Cria uma matrícula nova ligada a esta, com o preço atual do plano.
            </Text>
            <Button component={Link} href={`/painel/matriculas/nova?reativar=${matricula.id}`}>
              Reativar matrícula
            </Button>
          </Stack>
        )}
      </Paper>
    );
  }

  const outrasTurmas = turmas.filter((t) => t.id !== matricula.turma.id);

  return (
    <Paper withBorder p="md">
      <Title order={4} mb="sm">
        Ações
      </Title>
      <Stack gap="lg">
        {matricula.status === 'ATIVA' && (
          <>
            <FormAcao
              matriculaId={matricula.id}
              acao="trocar"
              titulo="Trocar de turma"
              explicacao="Mantém o plano, o valor e o vencimento. Só para turmas do mesmo dono do dinheiro."
              botao="Trocar"
            >
              <NativeSelect
                name="turmaId"
                label="Nova turma"
                style={{ flex: 1, minWidth: 180 }}
                data={[
                  { value: '', label: 'Escolha a turma' },
                  ...outrasTurmas.map((t) => ({
                    value: t.id,
                    label: t.vagas > 0 ? `${t.nome} (${t.vagas} vaga(s))` : `${t.nome} (lotada)`,
                    disabled: t.vagas <= 0,
                  })),
                ]}
              />
            </FormAcao>
            <FormAcao
              matriculaId={matricula.id}
              acao="trancar"
              titulo="Trancar"
              explicacao="O aluno pausa as aulas: libera a vaga e para de gerar mensalidades."
              botao="Trancar"
              cor="yellow"
            >
              {campoMotivo}
            </FormAcao>
          </>
        )}
        {matricula.status === 'TRANCADA' && (
          <FormAcao
            matriculaId={matricula.id}
            acao="destrancar"
            titulo="Destrancar"
            explicacao="O aluno volta para a turma, se ainda houver vaga."
            botao="Destrancar"
            cor="green"
          />
        )}
        <FormAcao
          matriculaId={matricula.id}
          acao="cancelar"
          titulo="Cancelar"
          explicacao="O aluno sai de vez. As mensalidades já geradas continuam valendo."
          confirmar="Cancelar esta matrícula? Ela pode ser reativada depois."
          botao="Cancelar matrícula"
          cor="red"
        >
          {campoMotivo}
        </FormAcao>
      </Stack>
    </Paper>
  );
}
