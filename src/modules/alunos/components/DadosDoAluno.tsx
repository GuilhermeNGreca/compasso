'use client';

import {
  Button,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  TextInput,
  Title,
} from '@mantine/core';
import { useActionState } from 'react';
import { useAvisoDoResultado } from '@/components/ui/useAvisoDoResultado';
import { ESTADO_INICIAL } from '@/lib/acoes';
import { formatarCpf, formatarTelefone } from '@/lib/format';
import { alterarStatusAluno, salvarDadosAluno } from '../alunos.actions';

type Aluno = {
  id: string;
  nome: string;
  status: 'ATIVO' | 'INATIVO';
  dataNascimento: string | null;
  email: string | null;
  cpf: string | null;
  telefone: string | null;
  observacoesSaude: string | null;
  temAcessoPortal: boolean;
};

export function FormularioDadosAluno({ aluno }: { aluno: Aluno }) {
  const [estado, acao, enviando] = useActionState(salvarDadosAluno, ESTADO_INICIAL);
  useAvisoDoResultado(estado);

  return (
    <Paper withBorder p="md">
      <Title order={4} mb="sm">
        Dados do aluno
      </Title>
      <form action={acao}>
        <input type="hidden" name="alunoId" value={aluno.id} />
        <Stack gap="sm">
          <TextInput name="nome" label="Nome completo" defaultValue={aluno.nome} required />
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            <TextInput
              name="dataNascimento"
              label="Data de nascimento"
              type="date"
              defaultValue={aluno.dataNascimento ?? ''}
            />
            <TextInput
              name="telefone"
              label="Telefone"
              defaultValue={aluno.telefone ? formatarTelefone(aluno.telefone) : ''}
            />
            <TextInput
              name="cpf"
              label="CPF do aluno"
              description="Para o aluno adulto pagar online"
              placeholder="000.000.000-00"
              defaultValue={aluno.cpf ? formatarCpf(aluno.cpf) : ''}
            />
          </SimpleGrid>
          <Textarea
            name="observacoesSaude"
            label="Observações de saúde"
            defaultValue={aluno.observacoesSaude ?? ''}
            autosize
            minRows={2}
          />
          <Text size="sm" c="dimmed">
            E-mail: {aluno.email ?? 'não informado'}.{' '}
            {aluno.temAcessoPortal ? 'Tem acesso ao portal.' : 'Sem acesso próprio ao portal.'}
          </Text>
          <Group>
            <Button type="submit" loading={enviando}>
              Salvar dados
            </Button>
          </Group>
        </Stack>
      </form>
    </Paper>
  );
}

export function BotaoStatusAluno({ aluno }: { aluno: Pick<Aluno, 'id' | 'nome' | 'status'> }) {
  const [estado, acao, enviando] = useActionState(alterarStatusAluno, ESTADO_INICIAL);
  useAvisoDoResultado(estado);
  const inativar = aluno.status === 'ATIVO';

  return (
    <form
      action={acao}
      onSubmit={(evento) => {
        const mensagem = `Inativar ${aluno.nome}? O cadastro continua guardado e pode ser reativado.`;
        if (inativar && !window.confirm(mensagem)) evento.preventDefault();
      }}
    >
      <input type="hidden" name="alunoId" value={aluno.id} />
      <input type="hidden" name="acao" value={inativar ? 'inativar' : 'reativar'} />
      <Button
        type="submit"
        size="xs"
        variant={inativar ? 'light' : 'filled'}
        color={inativar ? 'red' : 'green'}
        loading={enviando}
      >
        {inativar ? 'Inativar aluno' : 'Reativar aluno'}
      </Button>
    </form>
  );
}
