import { Paper, Stack, Text, Title } from '@mantine/core';
import type { Metadata } from 'next';
import { horariosFicticios, mensalidadesFicticias } from '@/lib/dados-ficticios';
import { CartaoMensalidade } from '@/modules/financeiro/components/CartaoMensalidade';

export const metadata: Metadata = { title: 'Início' };

export default function PaginaPortal() {
  const pendentes = mensalidadesFicticias.filter((m) => m.status !== 'EM_DIA');
  const proximaAula = horariosFicticios[0];

  return (
    <Stack gap="lg">
      <Title order={2}>Olá, Mariana</Title>

      <Stack gap="xs">
        <Title order={4}>Mensalidades em aberto</Title>
        {pendentes.length === 0 && <Text c="dimmed">Tudo pago por aqui.</Text>}
        {pendentes.map((mensalidade) => (
          <CartaoMensalidade key={mensalidade.id} mensalidade={mensalidade} />
        ))}
      </Stack>

      {proximaAula && (
        <Stack gap="xs">
          <Title order={4}>Próxima aula</Title>
          <Paper withBorder p="md">
            <Text fw={700}>{proximaAula.turma}</Text>
            <Text size="sm" c="dimmed">
              {proximaAula.dia}, {proximaAula.horario}, {proximaAula.sala}
            </Text>
          </Paper>
        </Stack>
      )}
    </Stack>
  );
}
