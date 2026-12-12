import { Paper, Stack, Text, Title } from '@mantine/core';
import type { Metadata } from 'next';
import { exigirPapel } from '@/lib/auth/sessao';
import { formatarData } from '@/lib/format';
import { listarAlunosDoUsuario } from '@/modules/alunos/alunos.service';
import { listarAvisosParaTurmas } from '@/modules/avisos/avisos.service';

export const metadata: Metadata = { title: 'Avisos' };

export default async function PaginaAvisos() {
  const { usuario, escola } = await exigirPapel(['ALUNO', 'RESPONSAVEL']);
  const alunos = await listarAlunosDoUsuario(escola.id, usuario.id);
  const avisos = await listarAvisosParaTurmas(
    escola.id,
    alunos.flatMap((a) => a.turmaIds),
  );

  return (
    <Stack gap="md">
      <Title order={2}>Avisos</Title>
      {avisos.length === 0 && <Text c="dimmed">Nenhum aviso por enquanto.</Text>}
      {avisos.map((aviso) => (
        <Paper key={aviso.id} withBorder p="md">
          <Text size="xs" c="dimmed">
            {formatarData(aviso.criadoEm)}
            {aviso.turma ? `, para a turma ${aviso.turma}` : ', para a escola toda'}
          </Text>
          <Text fw={700}>{aviso.titulo}</Text>
          <Text size="sm" mt={4}>
            {aviso.mensagem}
          </Text>
        </Paper>
      ))}
    </Stack>
  );
}
