import { Paper, Stack, Text, Title } from '@mantine/core';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TextoLink } from '@/components/ui/Links';
import { exigirPapel } from '@/lib/auth/sessao';
import { formatarData } from '@/lib/format';
import { FormularioAgendar } from '@/modules/reposicoes/components/FormularioAgendar';
import { ErroReposicao, opcoesDeReposicao } from '@/modules/reposicoes/reposicoes.service';
import { diaDaSemana, NOMES_DIAS, resumoDosHorarios } from '@/modules/turmas/horarios';

export const metadata: Metadata = { title: 'Agendar reposição' };

export default async function PaginaAgendarReposicao(
  props: PageProps<'/painel/presenca/reposicoes/[id]'>,
) {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const { id } = await props.params;
  let dados;
  try {
    dados = await opcoesDeReposicao(escola.id, id);
  } catch (e) {
    if (e instanceof ErroReposicao) notFound();
    throw e;
  }
  const { reposicao, turmas } = dados;
  const opcoes = turmas.flatMap((t) =>
    t.datas.map((d) => ({
      value: `${t.id}|${d.data}`,
      label: `${t.nome}: ${NOMES_DIAS[diaDaSemana(d.data)]}, ${formatarData(d.data)} (${d.vagas} vaga(s))`,
    })),
  );

  return (
    <Stack gap="lg" maw={640}>
      <div>
        <TextoLink href="/painel/presenca" size="sm">
          Voltar para presença
        </TextoLink>
        <Title order={2} mt={4}>
          Agendar reposição
        </Title>
      </div>

      <Paper withBorder p="md">
        <Text fw={700}>{reposicao.aluno}</Text>
        <Text size="sm" c="dimmed">
          {reposicao.motivo === 'FALTA' ? 'Faltou em' : 'Sem aula em'} {reposicao.turmaOrigem} (
          {reposicao.modalidade}) em {formatarData(reposicao.dataFalta)}.
        </Text>
        <Text size="sm">Crédito vale até {formatarData(reposicao.expiraEm)}.</Text>
      </Paper>

      {reposicao.status === 'AGENDADA' ? (
        <Text c="dimmed">
          Já agendada para {reposicao.turmaDestino}, em{' '}
          {reposicao.dataAgendada ? formatarData(reposicao.dataAgendada) : ''}. Para escolher outra
          aula, desmarque na lista de reposições.
        </Text>
      ) : reposicao.status !== 'DISPONIVEL' ? (
        <Text c="dimmed">Este crédito não está disponível para agendar.</Text>
      ) : opcoes.length === 0 ? (
        <Text c="dimmed">
          Nenhuma turma da mesma modalidade e nível com vaga até o vencimento do crédito.
        </Text>
      ) : (
        <>
          <Stack gap={4}>
            {turmas.map((t) => (
              <Text key={t.id} size="sm">
                <b>{t.nome}</b>: {resumoDosHorarios(t.horarios).join('. ')}
              </Text>
            ))}
          </Stack>
          <FormularioAgendar reposicaoId={reposicao.id} opcoes={opcoes} />
        </>
      )}
    </Stack>
  );
}
