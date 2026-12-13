import { Badge, Grid, GridCol, Group, Paper, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import { IconAlertTriangle, IconCash, IconUserPlus, IconUsers } from '@tabler/icons-react';
import type { Metadata } from 'next';
import { BotaoLink, TextoLink } from '@/components/ui/Links';
import { StatCard } from '@/components/ui/StatCard';
import { exigirPapel } from '@/lib/auth/sessao';
import { formatarMoeda } from '@/lib/format';
import { obterDiaDaEscola, obterIndicadores } from '@/modules/dashboard/dashboard.service';

export const metadata: Metadata = { title: 'Painel' };

function Linha({ primeira, children }: { primeira: boolean; children: React.ReactNode }) {
  return (
    <Group
      justify="space-between"
      wrap="nowrap"
      p="sm"
      style={primeira ? undefined : { borderTop: '1px solid var(--mantine-color-gray-2)' }}
    >
      {children}
    </Group>
  );
}

export default async function PaginaPainel() {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const [dados, dia] = await Promise.all([
    obterIndicadores(escola.id),
    obterDiaDaEscola(escola.id),
  ]);
  const { atencao } = dia;

  const pendencias = [
    atencao.cobrancasEmAtraso > 0 && {
      texto: `${atencao.cobrancasEmAtraso} mensalidade(s) em atraso, de ${atencao.alunosEmAtraso} aluno(s)`,
      href: '/painel/financeiro',
      rotulo: 'Ver atrasos',
    },
    atencao.reposicoesParaAgendar > 0 && {
      texto:
        `${atencao.reposicoesParaAgendar} crédito(s) de reposição para agendar` +
        (atencao.reposicoesVencendo > 0
          ? `, ${atencao.reposicoesVencendo} vencendo em 7 dias`
          : ''),
      href: '/painel/presenca',
      rotulo: 'Agendar',
    },
    atencao.leadsSemContato > 0 && {
      texto: `${atencao.leadsSemContato} interessado(s) novo(s) esperando contato`,
      href: '/painel/leads?status=NOVO',
      rotulo: 'Ver leads',
    },
    atencao.turmasLotadas.length > 0 && {
      texto: `Turma(s) lotada(s): ${atencao.turmasLotadas.join(', ')}`,
      href: '/painel/turmas',
      rotulo: 'Ver turmas',
    },
  ].filter((p) => p !== false);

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
          detalhe="Com matrícula ativa"
        />
        <StatCard
          titulo="Recebido no mês"
          valor={formatarMoeda(dados.recebidoNoMesCentavos)}
          icone={<IconCash size={20} />}
          cor="green"
          detalhe={`Escola ${formatarMoeda(dia.receita.escolaCentavos)}, independentes ${formatarMoeda(dia.receita.independentesCentavos)}`}
        />
        <StatCard
          titulo="Em atraso"
          valor={formatarMoeda(dados.emAtrasoCentavos)}
          icone={<IconAlertTriangle size={20} />}
          cor="red"
          detalhe="Mensalidades vencidas"
        />
        <StatCard
          titulo="Novos leads"
          valor={String(dados.novosLeads)}
          icone={<IconUserPlus size={20} />}
          detalhe="Nos últimos 30 dias"
        />
      </SimpleGrid>

      <Grid gap="lg">
        <GridCol span={{ base: 12, md: 6 }}>
          <Stack gap="xs">
            <Title order={4}>Aulas de hoje</Title>
            {dia.semAulaHoje && <Text c="dimmed">Hoje é dia sem aula no calendário.</Text>}
            {!dia.semAulaHoje && dia.aulasDeHoje.length === 0 && (
              <Text c="dimmed">Nenhuma aula hoje.</Text>
            )}
            {dia.aulasDeHoje.length > 0 && (
              <Paper withBorder>
                {dia.aulasDeHoje.map((aula, i) => (
                  <Linha key={`${aula.turmaId}-${aula.horaInicio}`} primeira={i === 0}>
                    <div>
                      <Text fw={700} size="sm">
                        {aula.horaInicio} às {aula.horaFim}, {aula.turma}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {aula.professor ?? 'Sem professor'}
                      </Text>
                    </div>
                    {aula.chamadaFeita ? (
                      <Badge color="green" variant="light" tt="none" style={{ flexShrink: 0 }}>
                        Chamada feita
                      </Badge>
                    ) : (
                      <BotaoLink
                        href={`/painel/presenca?turma=${aula.turmaId}`}
                        size="xs"
                        variant="light"
                        style={{ flexShrink: 0 }}
                      >
                        Fazer chamada
                      </BotaoLink>
                    )}
                  </Linha>
                ))}
              </Paper>
            )}
          </Stack>
        </GridCol>

        <GridCol span={{ base: 12, md: 6 }}>
          <Stack gap="xs">
            <Title order={4}>Precisa de atenção</Title>
            {pendencias.length === 0 ? (
              <Text c="dimmed">Tudo em dia.</Text>
            ) : (
              <Paper withBorder>
                {pendencias.map((p, i) => (
                  <Linha key={p.href} primeira={i === 0}>
                    <Text size="sm">{p.texto}</Text>
                    <TextoLink href={p.href} size="sm" fw={700} style={{ flexShrink: 0 }}>
                      {p.rotulo}
                    </TextoLink>
                  </Linha>
                ))}
              </Paper>
            )}
          </Stack>
        </GridCol>
      </Grid>
    </Stack>
  );
}
