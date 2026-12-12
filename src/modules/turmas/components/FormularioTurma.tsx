'use client';

import {
  ActionIcon,
  Alert,
  Button,
  Group,
  NativeSelect,
  NumberInput,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { IconAlertCircle, IconPlus, IconTrash } from '@tabler/icons-react';
import Link from 'next/link';
import { useActionState, useState } from 'react';
import { useAvisoDoResultado } from '@/components/ui/useAvisoDoResultado';
import { ESTADO_INICIAL } from '@/lib/acoes';
import { NOMES_DIAS } from '../horarios';
import { salvarTurma } from '../turmas.actions';
import classes from './FormularioTurma.module.css';
import type { TurmaResumo } from '../turmas.service';

type Modalidade = { id: string; nome: string; niveis: { id: string; nome: string }[] };
type Professor = { id: string; nome: string; tipo: 'CONTRATADO' | 'INDEPENDENTE' };
type LinhaHorario = { chave: number; diaSemana: number; horaInicio: string; horaFim: string };

const OPCOES_DIAS = NOMES_DIAS.map((nome, dia) => ({ value: String(dia), label: nome }));

export function FormularioTurma({
  turma,
  modalidades,
  professores,
}: {
  turma: TurmaResumo | null;
  modalidades: Modalidade[];
  professores: Professor[];
}) {
  const [estado, acao, enviando] = useActionState(salvarTurma, ESTADO_INICIAL);
  useAvisoDoResultado(estado);

  const [modalidadeId, setModalidadeId] = useState(turma?.modalidadeId ?? modalidades[0]?.id ?? '');
  const [donoId, setDonoId] = useState(turma?.professorDonoId ?? '');
  const [horarios, setHorarios] = useState<LinhaHorario[]>(
    turma?.horarios.length
      ? turma.horarios.map((h, i) => ({ chave: i, ...h }))
      : [{ chave: 0, diaSemana: 1, horaInicio: '18:00', horaFim: '19:00' }],
  );

  const niveis = modalidades.find((m) => m.id === modalidadeId)?.niveis ?? [];
  const independentes = professores.filter((p) => p.tipo === 'INDEPENDENTE');
  const dono = independentes.find((p) => p.id === donoId);
  // Com alunos ativos, as mensalidades já seguem um dono: ele não pode mudar
  const donoTravado = (turma?.ocupadas ?? 0) > 0;

  function mudarHorario(
    chave: number,
    campo: 'diaSemana' | 'horaInicio' | 'horaFim',
    valor: string,
  ) {
    setHorarios((atuais) =>
      atuais.map((h) =>
        h.chave === chave ? { ...h, [campo]: campo === 'diaSemana' ? Number(valor) : valor } : h,
      ),
    );
  }

  function adicionarHorario() {
    setHorarios((atuais) => {
      const ultimo = atuais.at(-1);
      const chave = Math.max(-1, ...atuais.map((h) => h.chave)) + 1;
      return [
        ...atuais,
        {
          chave,
          diaSemana: ultimo ? (ultimo.diaSemana + 2) % 7 : 1,
          horaInicio: ultimo?.horaInicio ?? '18:00',
          horaFim: ultimo?.horaFim ?? '19:00',
        },
      ];
    });
  }

  if (modalidades.length === 0) {
    return (
      <Alert color="yellow" variant="light">
        Cadastre uma modalidade antes de criar turmas, em{' '}
        <Link href="/painel/configuracoes">Configurações</Link>.
      </Alert>
    );
  }

  return (
    <form action={acao}>
      {turma && <input type="hidden" name="turmaId" value={turma.id} />}
      <Stack gap="lg" maw={760}>
        {estado.erro && (
          <Alert color="red" variant="light" icon={<IconAlertCircle size={18} />}>
            {estado.erro}
          </Alert>
        )}

        <Paper withBorder p="md">
          <Title order={4} mb="sm">
            Turma
          </Title>
          <Stack gap="sm">
            <TextInput
              name="nome"
              label="Nome da turma"
              placeholder="Ex.: Ballet Infantil II"
              defaultValue={turma?.nome}
              required
            />
            <SimpleGrid cols={{ base: 1, sm: 2 }}>
              <NativeSelect
                name="modalidadeId"
                label="Modalidade"
                value={modalidadeId}
                onChange={(evento) => setModalidadeId(evento.currentTarget.value)}
                data={modalidades.map((m) => ({ value: m.id, label: m.nome }))}
              />
              {/* A chave recria o campo ao trocar de modalidade, para não sobrar nível de outra */}
              <NativeSelect
                key={modalidadeId}
                name="nivelId"
                label="Nível"
                defaultValue={turma?.modalidadeId === modalidadeId ? (turma.nivelId ?? '') : ''}
                data={[
                  { value: '', label: 'Sem nível' },
                  ...niveis.map((n) => ({ value: n.id, label: n.nome })),
                ]}
              />
            </SimpleGrid>
            <SimpleGrid cols={{ base: 1, sm: 3 }}>
              <NumberInput
                name="capacidade"
                label="Capacidade"
                description="Máximo de alunos"
                min={1}
                defaultValue={turma?.capacidade ?? 12}
                allowDecimal={false}
                required
              />
              <NumberInput
                name="idadeMin"
                label="Idade mínima"
                description="Opcional"
                min={0}
                defaultValue={turma?.idadeMin ?? ''}
                allowDecimal={false}
              />
              <NumberInput
                name="idadeMax"
                label="Idade máxima"
                description="Opcional"
                min={0}
                defaultValue={turma?.idadeMax ?? ''}
                allowDecimal={false}
              />
            </SimpleGrid>
          </Stack>
        </Paper>

        <Paper withBorder p="md">
          <Title order={4}>Professor e dono do dinheiro</Title>
          <Text size="sm" c="dimmed" mb="sm">
            As mensalidades desta turma vão para o dono do dinheiro. Turma de professor independente
            é dada por ele.
          </Text>
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            <NativeSelect
              name="professorDonoId"
              label="Dono do dinheiro"
              value={donoId}
              onChange={(evento) => setDonoId(evento.currentTarget.value)}
              disabled={donoTravado}
              description={donoTravado ? 'Não muda enquanto houver matrículas ativas.' : undefined}
              data={[
                { value: '', label: 'Escola' },
                ...independentes.map((p) => ({ value: p.id, label: `${p.nome} (independente)` })),
              ]}
            />
            {/* Campo desabilitado não é enviado: o valor vai num campo oculto */}
            {donoTravado && <input type="hidden" name="professorDonoId" value={donoId} />}
            {dono ? (
              <TextInput label="Professor" value={dono.nome} readOnly />
            ) : (
              <NativeSelect
                name="professorId"
                label="Professor"
                defaultValue={turma?.professorId ?? ''}
                data={[
                  { value: '', label: 'A definir' },
                  ...professores.map((p) => ({ value: p.id, label: p.nome })),
                ]}
              />
            )}
          </SimpleGrid>
        </Paper>

        <Paper withBorder p="md">
          <Title order={4} mb="sm">
            Horários
          </Title>
          <Stack gap="xs">
            {horarios.map((h) => (
              <div key={h.chave} className={classes.linhaHorario}>
                <NativeSelect
                  name="diaSemana"
                  aria-label="Dia da semana"
                  value={String(h.diaSemana)}
                  onChange={(e) => mudarHorario(h.chave, 'diaSemana', e.currentTarget.value)}
                  data={OPCOES_DIAS}
                  className={classes.dia}
                />
                <TextInput
                  name="horaInicio"
                  type="time"
                  aria-label="Início"
                  value={h.horaInicio}
                  onChange={(e) => mudarHorario(h.chave, 'horaInicio', e.currentTarget.value)}
                  required
                />
                <TextInput
                  name="horaFim"
                  type="time"
                  aria-label="Fim"
                  value={h.horaFim}
                  onChange={(e) => mudarHorario(h.chave, 'horaFim', e.currentTarget.value)}
                  required
                />
                <ActionIcon
                  variant="subtle"
                  color="red"
                  size="lg"
                  aria-label="Remover horário"
                  disabled={horarios.length === 1}
                  onClick={() => setHorarios((atuais) => atuais.filter((x) => x.chave !== h.chave))}
                >
                  <IconTrash size={18} />
                </ActionIcon>
              </div>
            ))}
          </Stack>
          <Button
            variant="subtle"
            leftSection={<IconPlus size={16} />}
            onClick={adicionarHorario}
            mt="sm"
            px={0}
          >
            Adicionar horário
          </Button>
        </Paper>

        <Group>
          <Button type="submit" loading={enviando}>
            {turma ? 'Salvar turma' : 'Criar turma'}
          </Button>
          <Button component={Link} href="/painel/turmas" variant="default">
            Voltar
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
