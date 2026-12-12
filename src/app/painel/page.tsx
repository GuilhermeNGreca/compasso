import { SimpleGrid, Stack, Text, Title } from '@mantine/core';
import { IconAlertTriangle, IconCash, IconUserPlus, IconUsers } from '@tabler/icons-react';
import type { Metadata } from 'next';
import { StatCard } from '@/components/ui/StatCard';
import { indicadoresFicticios } from '@/lib/dados-ficticios';
import { formatarMoeda } from '@/lib/format';

export const metadata: Metadata = { title: 'Painel' };

export default function PaginaPainel() {
  const dados = indicadoresFicticios;

  return (
    <Stack gap="lg">
      <div>
        <Title order={2}>Início</Title>
        <Text c="dimmed">Resumo da escola neste mês.</Text>
      </div>
      <SimpleGrid cols={{ base: 1, xs: 2, md: 4 }} spacing="md">
        <StatCard
          titulo="Alunos ativos"
          valor={String(dados.alunosAtivos)}
          icone={<IconUsers size={20} />}
        />
        <StatCard
          titulo="Recebido no mês"
          valor={formatarMoeda(dados.recebidoNoMesCentavos)}
          icone={<IconCash size={20} />}
          cor="green"
        />
        <StatCard
          titulo="Em atraso"
          valor={formatarMoeda(dados.emAtrasoCentavos)}
          icone={<IconAlertTriangle size={20} />}
          cor="red"
        />
        <StatCard
          titulo="Novos leads"
          valor={String(dados.novosLeads)}
          icone={<IconUserPlus size={20} />}
          detalhe="Nos últimos 30 dias"
        />
      </SimpleGrid>
    </Stack>
  );
}
