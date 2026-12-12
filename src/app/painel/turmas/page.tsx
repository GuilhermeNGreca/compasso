import { Group, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import { IconPlus } from '@tabler/icons-react';
import type { Metadata } from 'next';
import { BotaoLink } from '@/components/ui/Links';
import { exigirPapel } from '@/lib/auth/sessao';
import { CartaoTurma } from '@/modules/turmas/components/CartaoTurma';
import { listarTurmasDaEscola } from '@/modules/turmas/turmas.service';

export const metadata: Metadata = { title: 'Turmas' };

export default async function PaginaTurmas() {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const turmas = await listarTurmasDaEscola(escola.id);
  const ativas = turmas.filter((t) => t.ativa);
  const arquivadas = turmas.filter((t) => !t.ativa);
  const alunos = ativas.reduce((total, t) => total + t.ocupadas, 0);
  const vagas = ativas.reduce((total, t) => total + t.capacidade, 0);

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-start">
        <div>
          <Title order={2}>Turmas</Title>
          <Text c="dimmed">
            {ativas.length} turma(s) ativa(s), com {alunos} de {vagas} vagas ocupadas.
          </Text>
        </div>
        <BotaoLink href="/painel/turmas/nova" leftSection={<IconPlus size={16} />}>
          Nova turma
        </BotaoLink>
      </Group>

      {ativas.length === 0 && (
        <Text c="dimmed">Nenhuma turma ativa. Crie a primeira em &quot;Nova turma&quot;.</Text>
      )}
      <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }}>
        {ativas.map((turma) => (
          <CartaoTurma key={turma.id} turma={turma} />
        ))}
      </SimpleGrid>

      {arquivadas.length > 0 && (
        <>
          <Title order={4} mt="md">
            Arquivadas
          </Title>
          <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }}>
            {arquivadas.map((turma) => (
              <CartaoTurma key={turma.id} turma={turma} />
            ))}
          </SimpleGrid>
        </>
      )}
    </Stack>
  );
}
