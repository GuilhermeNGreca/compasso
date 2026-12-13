import {
  Alert,
  Grid,
  GridCol,
  Group,
  NativeSelect,
  Paper,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BotaoLink, TextoLink } from '@/components/ui/Links';
import { exigirPapel } from '@/lib/auth/sessao';
import { formatarData } from '@/lib/format';
import { AcaoLead } from '@/modules/leads/components/AcaoLead';
import { FormularioLead } from '@/modules/leads/components/FormularioLead';
import { StatusLead } from '@/modules/leads/components/StatusLead';
import { salvarLead } from '@/modules/leads/leads.actions';
import { buscarLead, opcoesDeAulaExperimental } from '@/modules/leads/leads.service';
import { diaDaSemana, NOMES_DIAS } from '@/modules/turmas/horarios';
import { listarModalidadesComNiveis } from '@/modules/turmas/turmas.service';

export const metadata: Metadata = { title: 'Interessado' };

export default async function PaginaLead(props: PageProps<'/painel/leads/[id]'>) {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const { id } = await props.params;
  const { novo } = await props.searchParams;
  const lead = await buscarLead(escola.id, id);
  if (!lead) notFound();
  const [modalidades, aulas] = await Promise.all([
    listarModalidadesComNiveis(escola.id),
    opcoesDeAulaExperimental(escola.id),
  ]);

  // As aulas da modalidade de interesse aparecem primeiro
  const daModalidade = (m: string) => m === lead.modalidadeInteresse;
  const opcoesAula = [...aulas]
    .sort((a, b) => Number(daModalidade(b.modalidade)) - Number(daModalidade(a.modalidade)))
    .map((a) => ({
      value: `${a.turmaId}|${a.data}`,
      label: `${a.turma}: ${NOMES_DIAS[diaDaSemana(a.data)]}, ${formatarData(a.data).slice(0, 5)} às ${a.hora}`,
    }));

  const aberto = lead.status !== 'MATRICULADO' && lead.status !== 'PERDIDO';
  const formAgendar = (
    <AcaoLead
      leadId={lead.id}
      acao="agendar"
      rotulo={lead.status === 'AULA_EXPERIMENTAL' ? 'Remarcar aula' : 'Marcar aula experimental'}
      variante={lead.status === 'AULA_EXPERIMENTAL' ? 'default' : 'filled'}
    >
      <NativeSelect
        name="aula"
        label="Aula experimental"
        data={[{ value: '', label: 'Escolha turma e dia' }, ...opcoesAula]}
        w="100%"
      />
    </AcaoLead>
  );

  return (
    <Stack gap="lg">
      <div>
        <TextoLink href="/painel/leads" size="sm">
          Voltar para leads
        </TextoLink>
        <Group gap="sm" mt={4}>
          <Title order={2}>{lead.nome}</Title>
          <StatusLead status={lead.status} />
        </Group>
        <Text c="dimmed">Chegou em {formatarData(lead.criadoEm)}</Text>
      </div>

      {novo === '1' && (
        <Alert color="green" variant="light">
          Interessado cadastrado. Agora é só seguir os próximos passos.
        </Alert>
      )}

      <Grid gap="lg">
        <GridCol span={{ base: 12, md: 5 }}>
          <Paper withBorder p="md">
            <Title order={4} mb="sm">
              Próximo passo
            </Title>
            <Stack gap="md">
              {lead.status === 'AULA_EXPERIMENTAL' && lead.aulaExperimental && (
                <Alert color="yellow" variant="light">
                  Aula experimental em {lead.aulaExperimental.turma},{' '}
                  {NOMES_DIAS[diaDaSemana(lead.aulaExperimental.data)]?.toLowerCase()},{' '}
                  {formatarData(lead.aulaExperimental.data)} às {lead.aulaExperimental.hora}.
                </Alert>
              )}
              {lead.status === 'NOVO' && (
                <AcaoLead leadId={lead.id} acao="contatado" rotulo="Marcar como contatado" />
              )}
              {aberto && formAgendar}
              {aberto && (
                <BotaoLink
                  href={`/painel/alunos/novo?lead=${lead.id}`}
                  variant="light"
                  color="green"
                >
                  Cadastrar como aluno
                </BotaoLink>
              )}
              {aberto && (
                <AcaoLead
                  leadId={lead.id}
                  acao="perdido"
                  rotulo="Marcar como perdido"
                  variante="default"
                  cor="red"
                >
                  <TextInput name="motivo" label="Motivo (opcional)" w="100%" maxLength={200} />
                </AcaoLead>
              )}
              {lead.status === 'PERDIDO' && (
                <>
                  <Text size="sm">Motivo: {lead.motivoPerda ?? 'não informado'}.</Text>
                  <AcaoLead leadId={lead.id} acao="reabrir" rotulo="Reabrir" variante="light" />
                </>
              )}
              {lead.status === 'MATRICULADO' && (
                <>
                  <Text size="sm">Este interessado virou aluno.</Text>
                  {lead.alunoId && (
                    <BotaoLink href={`/painel/alunos/${lead.alunoId}`} variant="light">
                      Ver aluno
                    </BotaoLink>
                  )}
                </>
              )}
            </Stack>
          </Paper>
        </GridCol>
        <GridCol span={{ base: 12, md: 7 }}>
          <Paper withBorder p="md">
            <Title order={4} mb="sm">
              Dados
            </Title>
            <FormularioLead
              lead={lead}
              modalidades={modalidades.map((m) => m.nome)}
              salvar={salvarLead}
            />
          </Paper>
        </GridCol>
      </Grid>
    </Stack>
  );
}
