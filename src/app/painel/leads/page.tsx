import { Grid, GridCol, Group, Paper, Stack, Text, Title } from '@mantine/core';
import type { Metadata } from 'next';
import { BotaoLink, TextoLink } from '@/components/ui/Links';
import { exigirPapel } from '@/lib/auth/sessao';
import { formatarData, formatarTelefone } from '@/lib/format';
import { FormularioLead } from '@/modules/leads/components/FormularioLead';
import { StatusLead } from '@/modules/leads/components/StatusLead';
import { novoLead } from '@/modules/leads/leads.actions';
import { NOMES_STATUS_LEAD } from '@/modules/leads/leads.schemas';
import { contarPorStatus, listarLeads } from '@/modules/leads/leads.service';
import { listarModalidadesComNiveis } from '@/modules/turmas/turmas.service';

export const metadata: Metadata = { title: 'Leads' };

const ETAPAS = Object.keys(NOMES_STATUS_LEAD) as (keyof typeof NOMES_STATUS_LEAD)[];

export default async function PaginaLeads(props: PageProps<'/painel/leads'>) {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const { status: parametro } = await props.searchParams;
  const status = ETAPAS.find((e) => e === parametro) ?? null;
  const [leads, contagem, modalidades] = await Promise.all([
    listarLeads(escola.id, status),
    contarPorStatus(escola.id),
    listarModalidadesComNiveis(escola.id),
  ]);
  const total = Object.values(contagem).reduce((t, n) => t + n, 0);

  return (
    <Stack gap="lg">
      <div>
        <Title order={2}>Leads</Title>
        <Text c="dimmed">Interessados na escola, do primeiro contato até virar aluno.</Text>
      </div>

      <Group gap="xs">
        <BotaoLink href="/painel/leads" size="xs" variant={status ? 'default' : 'filled'}>
          Todos ({total})
        </BotaoLink>
        {ETAPAS.map((e) => (
          <BotaoLink
            key={e}
            href={`/painel/leads?status=${e}`}
            size="xs"
            variant={status === e ? 'filled' : 'default'}
          >
            {NOMES_STATUS_LEAD[e]} ({contagem[e]})
          </BotaoLink>
        ))}
      </Group>

      <Grid gap="lg">
        <GridCol span={{ base: 12, md: 7 }} order={{ base: 2, md: 1 }}>
          {leads.length === 0 ? (
            <Text c="dimmed">Nenhum interessado nesta etapa.</Text>
          ) : (
            <Paper withBorder>
              {leads.map((lead, i) => (
                <Group
                  key={lead.id}
                  justify="space-between"
                  align="flex-start"
                  wrap="nowrap"
                  p="sm"
                  style={i > 0 ? { borderTop: '1px solid var(--mantine-color-gray-2)' } : undefined}
                >
                  <Stack gap={2}>
                    <TextoLink href={`/painel/leads/${lead.id}`} fw={700} size="sm">
                      {lead.nome}
                    </TextoLink>
                    <Text size="xs" c="dimmed">
                      {[
                        lead.telefone ? formatarTelefone(lead.telefone) : lead.email,
                        lead.modalidadeInteresse,
                        lead.origem,
                      ]
                        .filter(Boolean)
                        .join(', ')}
                    </Text>
                    <Text size="xs">
                      {lead.status === 'AULA_EXPERIMENTAL' && lead.aulaExperimental
                        ? `Aula experimental: ${lead.aulaExperimental.turma}, ${formatarData(lead.aulaExperimental.data)} às ${lead.aulaExperimental.hora}`
                        : lead.status === 'PERDIDO' && lead.motivoPerda
                          ? `Motivo: ${lead.motivoPerda}`
                          : `Chegou em ${formatarData(lead.criadoEm)}`}
                    </Text>
                  </Stack>
                  <StatusLead status={lead.status} />
                </Group>
              ))}
            </Paper>
          )}
        </GridCol>
        <GridCol span={{ base: 12, md: 5 }} order={{ base: 1, md: 2 }}>
          <Paper withBorder p="md">
            <Title order={4} mb="sm">
              Novo interessado
            </Title>
            <FormularioLead modalidades={modalidades.map((m) => m.nome)} salvar={novoLead} />
          </Paper>
        </GridCol>
      </Grid>
    </Stack>
  );
}
