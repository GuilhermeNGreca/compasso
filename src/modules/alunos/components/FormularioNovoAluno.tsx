'use client';

import {
  Alert,
  Button,
  Code,
  Group,
  Paper,
  SegmentedControl,
  Select,
  SimpleGrid,
  Stack,
  Table,
  Text,
  Textarea,
  TextInput,
  Title,
} from '@mantine/core';
import { IconAlertCircle, IconCircleCheck } from '@tabler/icons-react';
import Link from 'next/link';
import { useActionState, useState } from 'react';
import { ESTADO_INICIAL } from '@/lib/acoes';
import { novoAluno, type EstadoNovoAluno } from '../alunos.actions';

type Responsavel = { id: string; nome: string; filhos: string[] };
type Modo = 'NENHUM' | 'NOVO' | 'EXISTENTE';

const ESTADO_NOVO: EstadoNovoAluno = { ...ESTADO_INICIAL, alunoId: null, acessos: [] };

/** Depois de cadastrar: mostra os acessos criados (com as senhas provisórias, uma única vez). */
function Concluido({ estado, onOutro }: { estado: EstadoNovoAluno; onOutro: () => void }) {
  return (
    <Paper withBorder p="lg">
      <Group gap="xs" mb="sm">
        <IconCircleCheck size={22} color="var(--mantine-color-green-6)" />
        <Title order={3}>Aluno cadastrado</Title>
      </Group>

      {estado.acessos.length === 0 ? (
        <Text c="dimmed">
          Ninguém recebeu acesso ao portal, porque nenhum e-mail foi informado.
        </Text>
      ) : (
        <>
          <Text size="sm" mb="sm">
            Passe estes acessos ao portal. As senhas provisórias aparecem só agora e são trocadas no
            primeiro acesso. O portal libera a entrada depois que o aluno tiver uma matrícula ativa.
          </Text>
          <Table withTableBorder>
            <Table.Tbody>
              {estado.acessos.map((acesso) => (
                <Table.Tr key={acesso.email}>
                  <Table.Td>{acesso.quem}</Table.Td>
                  <Table.Td>
                    <Code>{acesso.email}</Code>
                  </Table.Td>
                  <Table.Td>
                    {acesso.senhaProvisoria ? (
                      <Code fz="sm">{acesso.senhaProvisoria}</Code>
                    ) : (
                      <Text size="sm" c="dimmed">
                        Já tinha conta: entra com a senha dela
                      </Text>
                    )}
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </>
      )}

      <Group mt="lg">
        <Button component={Link} href={`/painel/alunos/${estado.alunoId}`}>
          Ver aluno
        </Button>
        <Button variant="default" onClick={onOutro}>
          Cadastrar outro aluno
        </Button>
      </Group>
    </Paper>
  );
}

/** Dados para começar o formulário preenchido (ex.: vindo de um interessado dos leads). */
export type InicioAluno = { leadId: string; nome: string; telefone: string; email: string };

function Formulario({
  responsaveis,
  inicio,
  onOutro,
}: {
  responsaveis: Responsavel[];
  inicio: InicioAluno | null;
  onOutro: () => void;
}) {
  const [estado, acao, enviando] = useActionState(novoAluno, ESTADO_NOVO);
  const [modo, setModo] = useState<Modo>('NOVO');

  if (estado.alunoId) return <Concluido estado={estado} onOutro={onOutro} />;

  return (
    <form action={acao}>
      {inicio && <input type="hidden" name="leadId" value={inicio.leadId} />}
      <Stack gap="lg" maw={720}>
        {estado.erro && (
          <Alert color="red" variant="light" icon={<IconAlertCircle size={18} />}>
            {estado.erro}
          </Alert>
        )}

        <Paper withBorder p="md">
          <Title order={4} mb="sm">
            Aluno
          </Title>
          <Stack gap="sm">
            <TextInput name="nome" label="Nome completo" required defaultValue={inicio?.nome} />
            <SimpleGrid cols={{ base: 1, sm: 2 }}>
              <TextInput name="dataNascimento" label="Data de nascimento" type="date" />
              <TextInput
                name="telefone"
                label="Telefone"
                placeholder="(41) 98765-4321"
                defaultValue={inicio?.telefone}
              />
            </SimpleGrid>
            <TextInput
              name="cpf"
              label="CPF do aluno (opcional)"
              description="Para o aluno adulto pagar online. Com responsável, vale o CPF dele."
              placeholder="000.000.000-00"
            />
            <TextInput
              name="email"
              defaultValue={inicio?.email}
              label="E-mail do aluno (opcional)"
              description="Com e-mail, o aluno ganha acesso ao portal."
              type="email"
            />
            <Textarea
              name="observacoesSaude"
              label="Observações de saúde (opcional)"
              placeholder="Alergias, restrições, contato de emergência..."
              autosize
              minRows={2}
            />
          </Stack>
        </Paper>

        <Paper withBorder p="md">
          <Title order={4}>Responsável</Title>
          <Text size="sm" c="dimmed" mb="sm">
            Para irmãos, escolha o responsável que já está cadastrado.
          </Text>
          <input type="hidden" name="responsavelModo" value={modo} />
          <SegmentedControl
            value={modo}
            onChange={(valor) => setModo(valor as Modo)}
            data={[
              { value: 'NOVO', label: 'Novo' },
              { value: 'EXISTENTE', label: 'Já cadastrado' },
              { value: 'NENHUM', label: 'Sem responsável' },
            ]}
            mb="sm"
          />

          {modo === 'NOVO' && (
            <Stack gap="sm">
              <TextInput name="responsavelNome" label="Nome do responsável" required />
              <SimpleGrid cols={{ base: 1, sm: 2 }}>
                <TextInput name="responsavelCpf" label="CPF" placeholder="000.000.000-00" />
                <TextInput name="responsavelTelefone" label="Telefone" />
              </SimpleGrid>
              <TextInput
                name="responsavelEmail"
                label="E-mail do responsável (opcional)"
                description="Com e-mail, o responsável ganha acesso ao portal e vê todos os filhos."
                type="email"
              />
            </Stack>
          )}

          {modo === 'EXISTENTE' && (
            <Select
              name="responsavelId"
              label="Responsável"
              placeholder="Busque pelo nome"
              searchable
              nothingFoundMessage="Nenhum responsável com esse nome"
              data={responsaveis.map((r) => ({
                value: r.id,
                label: r.filhos.length ? `${r.nome} (filhos: ${r.filhos.join(', ')})` : r.nome,
              }))}
              required
            />
          )}

          {modo === 'NENHUM' && (
            <Text size="sm" c="dimmed">
              Só para alunos maiores de 18 anos.
            </Text>
          )}
        </Paper>

        <Group>
          <Button type="submit" loading={enviando}>
            Cadastrar aluno
          </Button>
          <Button component={Link} href="/painel/alunos" variant="default">
            Voltar
          </Button>
        </Group>
      </Stack>
    </form>
  );
}

export function FormularioNovoAluno({
  responsaveis,
  inicio = null,
}: {
  responsaveis: Responsavel[];
  inicio?: InicioAluno | null;
}) {
  // Trocar a chave recria o formulário limpo em "Cadastrar outro aluno"
  const [chave, setChave] = useState(0);
  return (
    <Formulario
      key={chave}
      responsaveis={responsaveis}
      inicio={chave === 0 ? inicio : null}
      onOutro={() => setChave((c) => c + 1)}
    />
  );
}
