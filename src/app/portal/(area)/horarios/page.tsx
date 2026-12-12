import { Paper, Stack, Text, Title } from '@mantine/core';
import type { Metadata } from 'next';
import { exigirPapel } from '@/lib/auth/sessao';
import { listarAlunosDoUsuario } from '@/modules/alunos/alunos.service';
import { listarAulasDosAlunos } from '@/modules/turmas/turmas.service';

export const metadata: Metadata = { title: 'Horários' };

export default async function PaginaHorarios() {
  const { usuario, escola } = await exigirPapel(['ALUNO', 'RESPONSAVEL']);
  const alunos = await listarAlunosDoUsuario(escola.id, usuario.id);
  const aulas = await listarAulasDosAlunos(escola.id, alunos);
  // Aqui a lista segue a ordem da semana (segunda a domingo)
  const daSemana = [...aulas].sort(
    (a, b) =>
      ((a.diaSemana + 6) % 7) - ((b.diaSemana + 6) % 7) || a.horaInicio.localeCompare(b.horaInicio),
  );

  return (
    <Stack gap="md">
      <Title order={2}>Horários</Title>
      {daSemana.length === 0 && <Text c="dimmed">Nenhuma aula com matrícula ativa.</Text>}
      {daSemana.map((aula) => (
        <Paper key={aula.id} withBorder p="md">
          <Text size="sm" c="violeta.7" fw={700}>
            {aula.dia}, {aula.horaInicio} às {aula.horaFim}
          </Text>
          <Text fw={700}>{aula.turma}</Text>
          {alunos.length > 1 && (
            <Text size="sm" c="dimmed">
              {aula.alunos.join(' e ')}
            </Text>
          )}
        </Paper>
      ))}
    </Stack>
  );
}
