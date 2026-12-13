'use client';

import {
  Alert,
  Badge,
  Button,
  Code,
  Group,
  NumberInput,
  Paper,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { IconKey } from '@tabler/icons-react';
import { useActionState, useEffect, useRef, useState } from 'react';
import { useAvisoDoResultado } from '@/components/ui/useAvisoDoResultado';
import { ESTADO_INICIAL } from '@/lib/acoes';
import { formatarTelefone } from '@/lib/format';
import {
  novoProfessor,
  salvarTipoProfessor,
  type EstadoNovoProfessor,
} from '../professores.actions';

type Tipo = 'CONTRATADO' | 'INDEPENDENTE';

type Professor = {
  id: string;
  nome: string;
  email: string;
  telefone: string | null;
  tipo: Tipo;
  percentualProfessor: number;
  carteiraAsaas: string | null;
  ativo: boolean;
};

const TIPOS = [
  { value: 'CONTRATADO', label: 'Contratado' },
  { value: 'INDEPENDENTE', label: 'Independente' },
];

/** Tipo + percentual: o percentual só vale para independente. */
function CamposTipo({
  tipoInicial,
  percentualInicial,
}: {
  tipoInicial: Tipo;
  percentualInicial: number;
}) {
  const [tipo, setTipo] = useState<Tipo>(tipoInicial);
  return (
    <Group gap="xs" wrap="nowrap" align="center">
      <input type="hidden" name="tipo" value={tipo} />
      <SegmentedControl
        size="xs"
        value={tipo}
        onChange={(valor) => setTipo(valor as Tipo)}
        data={TIPOS}
      />
      <NumberInput
        name="percentualProfessor"
        aria-label="Percentual do professor"
        suffix="%"
        defaultValue={percentualInicial}
        min={0}
        max={100}
        allowDecimal={false}
        allowNegative={false}
        disabled={tipo === 'CONTRATADO'}
        size="xs"
        w={80}
      />
    </Group>
  );
}

function LinhaProfessor({ professor }: { professor: Professor }) {
  const [estado, acao, enviando] = useActionState(salvarTipoProfessor, ESTADO_INICIAL);
  useAvisoDoResultado(estado);

  return (
    <Paper withBorder p="sm">
      <form action={acao}>
        <input type="hidden" name="professorId" value={professor.id} />
        <Group justify="space-between" gap="sm">
          <div>
            <Group gap="xs">
              <Text fw={700}>{professor.nome}</Text>
              {!professor.ativo && (
                <Badge color="gray" variant="light" tt="none">
                  Inativo
                </Badge>
              )}
            </Group>
            <Text size="sm" c="dimmed">
              {professor.email}
              {professor.telefone ? `, ${formatarTelefone(professor.telefone)}` : ''}
            </Text>
          </div>
          <Group gap="xs">
            <CamposTipo
              tipoInicial={professor.tipo}
              percentualInicial={professor.percentualProfessor}
            />
            <Button type="submit" size="xs" variant="default" loading={enviando}>
              Salvar
            </Button>
          </Group>
        </Group>
        {professor.tipo === 'INDEPENDENTE' && (
          <TextInput
            name="carteiraAsaas"
            label="Carteira Asaas do professor"
            description="Código da carteira (walletId) da conta Asaas dele. Com ela, a parte do professor é repassada direto a cada pagamento. Vazio: a divisão aparece só nos relatórios."
            placeholder="Ex.: 0d6a5c3e-8f1b-4c2a-9e7d-1234567890ab"
            defaultValue={professor.carteiraAsaas ?? ''}
            size="xs"
            mt="sm"
            maw={420}
          />
        )}
      </form>
    </Paper>
  );
}

const ESTADO_NOVO: EstadoNovoProfessor = { ...ESTADO_INICIAL, senhaProvisoria: null, email: null };

function FormularioNovoProfessor() {
  const [estado, acao, enviando] = useActionState(novoProfessor, ESTADO_NOVO);
  useAvisoDoResultado(estado);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (estado.sucesso) ref.current?.reset();
  }, [estado]);

  return (
    <Paper withBorder p="md">
      <Title order={4} mb="sm">
        Cadastrar professor
      </Title>
      <form action={acao} ref={ref}>
        <Stack gap="sm">
          <SimpleGrid cols={{ base: 1, sm: 3 }}>
            <TextInput name="nome" label="Nome" required />
            <TextInput name="email" label="E-mail (login)" type="email" required />
            <TextInput name="telefone" label="Telefone" placeholder="(41) 98765-4321" />
          </SimpleGrid>
          <Group justify="space-between" align="flex-end">
            <Stack gap={4}>
              <Text size="sm" fw={500}>
                Tipo e % do professor (só independente)
              </Text>
              <CamposTipo tipoInicial="CONTRATADO" percentualInicial={0} />
            </Stack>
            <Button type="submit" loading={enviando}>
              Cadastrar
            </Button>
          </Group>
        </Stack>
      </form>

      {estado.senhaProvisoria && (
        <Alert
          mt="md"
          color="violeta"
          variant="light"
          icon={<IconKey size={18} />}
          title="Senha provisória"
        >
          Passe para o professor: e-mail <Code>{estado.email}</Code> e senha{' '}
          <Code fz="sm">{estado.senhaProvisoria}</Code>. Ela aparece só agora, e o professor troca
          no primeiro acesso.
        </Alert>
      )}
    </Paper>
  );
}

type ListaProfessoresProps = {
  professores: Professor[];
  independentes: { usados: number; limite: number };
};

export function ListaProfessores({ professores, independentes }: ListaProfessoresProps) {
  return (
    <Stack gap="md">
      <Text size="sm" c="dimmed">
        O independente cuida do próprio dinheiro e recebe o percentual definido aqui. O resto fica
        com a escola. Independentes em uso: {independentes.usados} de {independentes.limite} do
        plano.
      </Text>
      <FormularioNovoProfessor />
      {professores.map((professor) => (
        <LinhaProfessor key={professor.id} professor={professor} />
      ))}
    </Stack>
  );
}
