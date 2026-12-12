'use client';

import { Anchor, Group, Paper, Stack, Table, Text, TextInput } from '@mantine/core';
import { IconSearch } from '@tabler/icons-react';
import Link from 'next/link';
import { useState } from 'react';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatarData } from '@/lib/format';
import type { LinhaAluno } from '../alunos.service';

/** Lista de alunos com busca por nome: tabela no computador e cartões no celular. */
export function TabelaAlunos({ alunos }: { alunos: LinhaAluno[] }) {
  const [busca, setBusca] = useState('');

  const termo = busca.trim().toLowerCase();
  const filtrados = alunos.filter((aluno) => aluno.nome.toLowerCase().includes(termo));

  return (
    <Stack gap="md">
      <TextInput
        placeholder="Buscar por nome"
        leftSection={<IconSearch size={16} />}
        value={busca}
        onChange={(evento) => setBusca(evento.currentTarget.value)}
        maw={360}
        aria-label="Buscar aluno por nome"
      />

      {filtrados.length === 0 && (
        <Text c="dimmed">Nenhum aluno com esse nome. Confira a grafia ou limpe a busca.</Text>
      )}

      {filtrados.length > 0 && (
        <>
          <Paper withBorder visibleFrom="sm">
            <Table highlightOnHover verticalSpacing="sm" horizontalSpacing="md">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Nome</Table.Th>
                  <Table.Th>Turma</Table.Th>
                  <Table.Th>Vencimento</Table.Th>
                  <Table.Th>Status</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {filtrados.map((aluno) => (
                  <Table.Tr key={aluno.id}>
                    <Table.Td fw={600}>
                      <Anchor
                        component={Link}
                        href={`/painel/alunos/${aluno.id}`}
                        c="inherit"
                        fw={600}
                      >
                        {aluno.nome}
                      </Anchor>
                    </Table.Td>
                    <Table.Td>{aluno.turma}</Table.Td>
                    <Table.Td>{aluno.vencimento ? formatarData(aluno.vencimento) : '—'}</Table.Td>
                    <Table.Td>
                      <StatusBadge situacao={aluno.situacao} />
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Paper>

          <Stack gap="xs" hiddenFrom="sm">
            {filtrados.map((aluno) => (
              <Paper key={aluno.id} withBorder p="sm">
                <Anchor component={Link} href={`/painel/alunos/${aluno.id}`} c="inherit" fw={700}>
                  {aluno.nome}
                </Anchor>
                <Text size="sm" c="dimmed">
                  {aluno.turma}
                  {aluno.vencimento && `, vence em ${formatarData(aluno.vencimento)}`}
                </Text>
                <Group mt={6}>
                  <StatusBadge situacao={aluno.situacao} />
                </Group>
              </Paper>
            ))}
          </Stack>
        </>
      )}
    </Stack>
  );
}
