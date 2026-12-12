'use client';

import {
  Alert,
  Button,
  Group,
  NativeSelect,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import { IconAlertCircle } from '@tabler/icons-react';
import Link from 'next/link';
import { useActionState, useState } from 'react';
import { ESTADO_INICIAL } from '@/lib/acoes';
import { centavosParaTexto, formatarMoeda, lerReaisEmCentavos } from '@/lib/format';
import { salvarMatricula } from '../matriculas.actions';

type Opcoes = {
  alunos: { id: string; nome: string }[];
  turmas: { id: string; nome: string; vagas: number; professorDonoId: string | null }[];
  planos: { id: string; nome: string; valorCentavos: number; professorDonoId: string | null }[];
};

type Sugestao = {
  alunoId: string | null;
  turmaId: string | null;
  planoId: string | null;
  diaVencimento: number;
  descontoCentavos: number;
};

const DIAS = Array.from({ length: 28 }, (_, i) => String(i + 1));

export function FormularioMatricula({
  opcoes,
  sugestao,
  anteriorId,
  hoje,
}: {
  opcoes: Opcoes;
  sugestao: Sugestao;
  /** Preenchido quando é a reativação de uma matrícula cancelada */
  anteriorId: string | null;
  hoje: string;
}) {
  const [estado, acao, enviando] = useActionState(salvarMatricula, ESTADO_INICIAL);
  const [alunoId, setAlunoId] = useState<string | null>(sugestao.alunoId);
  const [turmaId, setTurmaId] = useState(sugestao.turmaId ?? '');
  const [planoId, setPlanoId] = useState(sugestao.planoId ?? '');
  const [desconto, setDesconto] = useState(
    sugestao.descontoCentavos ? centavosParaTexto(sugestao.descontoCentavos) : '',
  );

  const turma = opcoes.turmas.find((t) => t.id === turmaId);
  // O plano precisa ser do mesmo dono do dinheiro da turma
  const planosDaTurma = turma
    ? opcoes.planos.filter((p) => p.professorDonoId === turma.professorDonoId)
    : [];
  const plano = planosDaTurma.find((p) => p.id === planoId);
  const descontoCentavos = lerReaisEmCentavos(desconto || '0') ?? 0;
  const aluno = opcoes.alunos.find((a) => a.id === alunoId);

  return (
    <form action={acao}>
      {anteriorId && <input type="hidden" name="matriculaAnteriorId" value={anteriorId} />}
      <Stack gap="lg" maw={720}>
        {estado.erro && (
          <Alert color="red" variant="light" icon={<IconAlertCircle size={18} />}>
            {estado.erro}
          </Alert>
        )}

        <Paper withBorder p="md">
          <Stack gap="sm">
            {anteriorId ? (
              <>
                <input type="hidden" name="alunoId" value={alunoId ?? ''} />
                <TextInput label="Aluno" value={aluno?.nome ?? ''} readOnly />
              </>
            ) : (
              <Select
                name="alunoId"
                label="Aluno"
                placeholder="Busque pelo nome"
                searchable
                nothingFoundMessage="Nenhum aluno ativo com esse nome"
                data={opcoes.alunos.map((a) => ({ value: a.id, label: a.nome }))}
                value={alunoId}
                onChange={setAlunoId}
                required
              />
            )}

            <SimpleGrid cols={{ base: 1, sm: 2 }}>
              <NativeSelect
                name="turmaId"
                label="Turma"
                value={turmaId}
                onChange={(e) => {
                  setTurmaId(e.currentTarget.value);
                  setPlanoId('');
                }}
                data={[
                  { value: '', label: 'Escolha a turma' },
                  ...opcoes.turmas.map((t) => ({
                    value: t.id,
                    label: t.vagas > 0 ? `${t.nome} (${t.vagas} vaga(s))` : `${t.nome} (lotada)`,
                    disabled: t.vagas <= 0,
                  })),
                ]}
                required
              />
              <NativeSelect
                name="planoId"
                label="Plano"
                value={planoId}
                onChange={(e) => setPlanoId(e.currentTarget.value)}
                disabled={!turma}
                description={turma ? undefined : 'Escolha a turma primeiro.'}
                data={[
                  { value: '', label: 'Escolha o plano' },
                  ...planosDaTurma.map((p) => ({
                    value: p.id,
                    label: `${p.nome} (${formatarMoeda(p.valorCentavos)})`,
                  })),
                ]}
                required
              />
            </SimpleGrid>

            <SimpleGrid cols={{ base: 1, sm: 3 }}>
              <NativeSelect
                name="diaVencimento"
                label="Dia do vencimento"
                defaultValue={String(sugestao.diaVencimento)}
                data={DIAS}
              />
              <TextInput
                name="desconto"
                label="Desconto (R$)"
                placeholder="0,00"
                inputMode="decimal"
                value={desconto}
                onChange={(e) => setDesconto(e.currentTarget.value)}
              />
              <TextInput
                name="dataInicio"
                label="Início"
                type="date"
                defaultValue={hoje}
                required
              />
            </SimpleGrid>
          </Stack>
        </Paper>

        {plano && (
          <Paper withBorder p="md" bg="var(--mantine-color-violet-0)">
            <Text size="sm" c="dimmed">
              Mensalidade
            </Text>
            <Text fw={800} size="xl">
              {formatarMoeda(Math.max(0, plano.valorCentavos - descontoCentavos))}
            </Text>
            <Text size="sm" c="dimmed">
              Valor do plano hoje, {formatarMoeda(plano.valorCentavos)}
              {descontoCentavos > 0 ? `, menos ${formatarMoeda(descontoCentavos)} de desconto` : ''}
              . O primeiro mês é cobrado cheio.
            </Text>
          </Paper>
        )}

        <Group>
          <Button type="submit" loading={enviando}>
            {anteriorId ? 'Reativar matrícula' : 'Matricular'}
          </Button>
          <Button component={Link} href="/painel/matriculas" variant="default">
            Voltar
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
