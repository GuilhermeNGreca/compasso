'use client';

import { Alert, Badge, Button, Group, Paper, Radio, RadioGroup, Stack, Text } from '@mantine/core';
import { IconAlertCircle, IconCircleCheck } from '@tabler/icons-react';
import { useActionState } from 'react';
import { ESTADO_INICIAL, type EstadoAcao } from '@/lib/acoes';

type Aluno = {
  id: string;
  nome: string;
  reposicao: boolean;
  situacao: 'PRESENTE' | 'FALTA' | null;
};

/** Lista de alunos com Presente/Falta. Sem marcação anterior, todos começam como presentes. */
export function FormularioChamada({
  turmaId,
  data,
  alunos,
  salvar,
}: {
  turmaId: string;
  data: string;
  alunos: Aluno[];
  salvar: (estado: EstadoAcao, dados: FormData) => Promise<EstadoAcao>;
}) {
  const [estado, acao, enviando] = useActionState(salvar, ESTADO_INICIAL);

  return (
    <form action={acao}>
      <input type="hidden" name="turmaId" value={turmaId} />
      <input type="hidden" name="data" value={data} />
      <Stack gap="md">
        {estado.erro && (
          <Alert color="red" variant="light" icon={<IconAlertCircle size={18} />}>
            {estado.erro}
          </Alert>
        )}
        {estado.sucesso && (
          <Alert color="green" variant="light" icon={<IconCircleCheck size={18} />}>
            {estado.sucesso}
          </Alert>
        )}
        <Paper withBorder>
          {alunos.map((aluno, i) => (
            <Group
              key={aluno.id}
              justify="space-between"
              wrap="nowrap"
              p="sm"
              style={i > 0 ? { borderTop: '1px solid var(--mantine-color-gray-2)' } : undefined}
            >
              <Group gap={6} wrap="wrap">
                <Text fw={600} size="sm">
                  {aluno.nome}
                </Text>
                {aluno.reposicao && (
                  <Badge size="sm" variant="light" color="violet" tt="none">
                    Reposição
                  </Badge>
                )}
              </Group>
              <RadioGroup
                name={`presenca_${aluno.id}`}
                defaultValue={aluno.situacao === 'FALTA' ? 'FALTA' : 'PRESENTE'}
                aria-label={`Presença de ${aluno.nome}`}
              >
                <Group gap="md" wrap="nowrap">
                  <Radio value="PRESENTE" label="Presente" color="green" />
                  <Radio value="FALTA" label="Falta" color="red" />
                </Group>
              </RadioGroup>
            </Group>
          ))}
        </Paper>
        <Group>
          <Button type="submit" loading={enviando}>
            Salvar chamada
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
