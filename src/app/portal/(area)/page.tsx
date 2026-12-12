import { Paper, Stack, Text, Title } from '@mantine/core';
import type { Metadata } from 'next';
import { exigirPapel } from '@/lib/auth/sessao';
import { listarAlunosDoUsuario } from '@/modules/alunos/alunos.service';
import { CartaoMensalidade } from '@/modules/financeiro/components/CartaoMensalidade';
import { listarMensalidadesDosAlunos } from '@/modules/financeiro/financeiro.service';
import { listarAulasDosAlunos } from '@/modules/turmas/turmas.service';

export const metadata: Metadata = { title: 'Início' };

export default async function PaginaPortal() {
  const { usuario, escola } = await exigirPapel(['ALUNO', 'RESPONSAVEL']);
  const alunos = await listarAlunosDoUsuario(escola.id, usuario.id);
  const [mensalidades, aulas] = await Promise.all([
    listarMensalidadesDosAlunos(
      escola.id,
      alunos.map((a) => a.id),
    ),
    listarAulasDosAlunos(escola.id, alunos),
  ]);

  // Em aberto: da mais antiga para a mais nova
  const emAberto = mensalidades.filter((m) => m.situacao !== 'PAGA').reverse();
  const proximaAula = aulas[0];
  const primeiroNome = usuario.name.split(' ')[0];

  return (
    <Stack gap="lg">
      <Title order={2}>Olá, {primeiroNome}</Title>

      <Stack gap="xs">
        <Title order={4}>Mensalidades em aberto</Title>
        {emAberto.length === 0 && <Text c="dimmed">Tudo pago por aqui.</Text>}
        {emAberto.map((mensalidade) => (
          <CartaoMensalidade key={mensalidade.id} mensalidade={mensalidade} />
        ))}
      </Stack>

      {proximaAula && (
        <Stack gap="xs">
          <Title order={4}>Próxima aula</Title>
          <Paper withBorder p="md">
            <Text fw={700}>{proximaAula.turma}</Text>
            <Text size="sm" c="dimmed">
              {proximaAula.dia}, {proximaAula.horaInicio} às {proximaAula.horaFim}
            </Text>
            {alunos.length > 1 && <Text size="sm">{proximaAula.alunos.join(' e ')}</Text>}
          </Paper>
        </Stack>
      )}
    </Stack>
  );
}
