import { Group, Stack, Text, Title } from '@mantine/core';
import { IconPlus } from '@tabler/icons-react';
import type { Metadata } from 'next';
import { BotaoLink } from '@/components/ui/Links';
import { exigirPapel } from '@/lib/auth/sessao';
import { listarAlunosDaEscola } from '@/modules/alunos/alunos.service';
import { TabelaAlunos } from '@/modules/alunos/components/TabelaAlunos';

export const metadata: Metadata = { title: 'Alunos' };

export default async function PaginaAlunos(props: PageProps<'/painel/alunos'>) {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const { status } = await props.searchParams;
  const verInativos = status === 'inativos';
  const alunos = await listarAlunosDaEscola(escola.id, verInativos ? 'INATIVO' : 'ATIVO');

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-start">
        <div>
          <Title order={2}>Alunos</Title>
          <Text c="dimmed">
            {verInativos
              ? 'Alunos inativos. O cadastro fica guardado e pode ser reativado.'
              : 'Alunos ativos (inclusive com matrícula trancada) e a situação da mensalidade.'}
          </Text>
        </div>
        <BotaoLink href="/painel/alunos/novo" leftSection={<IconPlus size={16} />}>
          Novo aluno
        </BotaoLink>
      </Group>

      <Group gap="xs">
        <BotaoLink href="/painel/alunos" size="xs" variant={verInativos ? 'default' : 'light'}>
          Ativos
        </BotaoLink>
        <BotaoLink
          href="/painel/alunos?status=inativos"
          size="xs"
          variant={verInativos ? 'light' : 'default'}
        >
          Inativos
        </BotaoLink>
      </Group>

      <TabelaAlunos alunos={alunos} />
    </Stack>
  );
}
