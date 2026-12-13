import {
  Alert,
  Badge,
  Group,
  Paper,
  Stack,
  Tabs,
  TabsList,
  TabsPanel,
  TabsTab,
  Text,
  Title,
} from '@mantine/core';
import type { Metadata } from 'next';
import { exigirPapel } from '@/lib/auth/sessao';
import { hojeIso } from '@/lib/dayjs';
import { formatarData } from '@/lib/format';
import { BotaoRetirarDia } from '@/modules/calendario/components/BotaoRetirarDia';
import { FormularioDiaSemAula } from '@/modules/calendario/components/FormularioDiaSemAula';
import { NOMES_TIPO_DIA } from '@/modules/calendario/calendario.schemas';
import { listarDiasSemAula } from '@/modules/calendario/calendario.service';
import { buscarRegrasDoDono } from '@/modules/escolas/escolas.service';
import { TelaChamada } from '@/modules/presencas/components/TelaChamada';
import { salvarChamadaDaEscola } from '@/modules/presencas/presencas.actions';
import {
  abrirChamada,
  ErroPresenca,
  type ChamadaAberta,
} from '@/modules/presencas/presencas.service';
import { ListaReposicoes } from '@/modules/reposicoes/components/ListaReposicoes';
import { listarReposicoes } from '@/modules/reposicoes/reposicoes.service';
import { diaDaSemana, NOMES_DIAS, somarDias } from '@/modules/turmas/horarios';
import { listarTurmasDaEscola } from '@/modules/turmas/turmas.service';

export const metadata: Metadata = { title: 'Presença' };

const ABAS = ['reposicoes', 'chamada', 'calendario'] as const;

export default async function PaginaPresenca(props: PageProps<'/painel/presenca'>) {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const { turma: turmaId, data, aba, agendada } = await props.searchParams;
  const hoje = hojeIso();

  let chamada: ChamadaAberta | null = null;
  let problema: string | null = null;
  if (typeof turmaId === 'string') {
    try {
      chamada = await abrirChamada(
        escola.id,
        turmaId,
        null,
        typeof data === 'string' ? data : null,
      );
    } catch (e) {
      if (!(e instanceof ErroPresenca)) throw e;
      problema = e.message;
    }
  }
  const abaInicial =
    typeof turmaId === 'string' ? 'chamada' : (ABAS.find((a) => a === aba) ?? 'reposicoes');

  const [turmas, disponiveis, agendadas, historico, dias, regras] = await Promise.all([
    listarTurmasDaEscola(escola.id),
    listarReposicoes(escola.id, ['DISPONIVEL']),
    listarReposicoes(escola.id, ['AGENDADA']),
    listarReposicoes(escola.id, ['USADA', 'EXPIRADA']),
    // Mostra também os dias do último mês (para conferir créditos dados)
    listarDiasSemAula(escola.id, somarDias(hoje, -30)),
    buscarRegrasDoDono(escola.id, null),
  ]);

  return (
    <Stack gap="lg">
      <div>
        <Title order={2}>Presença</Title>
        <Text c="dimmed">Reposições, chamadas e dias sem aula.</Text>
      </div>

      {agendada === '1' && (
        <Alert color="green" variant="light">
          Reposição agendada. O aluno vai aparecer na chamada da turma nesse dia.
        </Alert>
      )}

      <Tabs defaultValue={abaInicial} keepMountedMode="display-none">
        <TabsList mb="md">
          <TabsTab value="reposicoes">Reposições ({disponiveis.length + agendadas.length})</TabsTab>
          <TabsTab value="chamada">Chamada</TabsTab>
          <TabsTab value="calendario">Dias sem aula</TabsTab>
        </TabsList>

        <TabsPanel value="reposicoes">
          <Stack gap="lg" maw={760}>
            <Text size="sm" c="dimmed">
              Cada falta registrada na chamada vira um crédito de reposição (validade de{' '}
              {regras?.reposicaoPrazoDias ?? 30} dias, até {regras?.reposicaoLimiteMes ?? 2} por mês
              por aluno). A reposição é numa turma da mesma modalidade e nível, com vaga.
            </Text>
            <Stack gap="xs">
              <Title order={4}>Disponíveis para agendar</Title>
              <ListaReposicoes reposicoes={disponiveis} vazio="Nenhum crédito disponível." />
            </Stack>
            <Stack gap="xs">
              <Title order={4}>Agendadas</Title>
              <ListaReposicoes reposicoes={agendadas} vazio="Nenhuma reposição agendada." />
            </Stack>
            <Stack gap="xs">
              <Title order={4}>Usadas e expiradas</Title>
              <ListaReposicoes reposicoes={historico} vazio="Nada por aqui ainda." />
            </Stack>
          </Stack>
        </TabsPanel>

        <TabsPanel value="chamada">
          <TelaChamada
            endereco="/painel/presenca"
            turmas={turmas.filter((t) => t.ativa)}
            chamada={chamada}
            problema={problema}
            salvar={salvarChamadaDaEscola}
          />
        </TabsPanel>

        <TabsPanel value="calendario">
          <Stack gap="lg" maw={760}>
            <Text size="sm" c="dimmed">
              Em feriados e recessos não há aula nem chamada.{' '}
              {regras?.reposicaoEmDiaSemAula
                ? 'Pelas regras da escola, os alunos das turmas que teriam aula ganham crédito de reposição.'
                : 'Pelas regras da escola, dia sem aula não gera crédito de reposição (dá para mudar em Configurações).'}
            </Text>
            <Paper withBorder p="md">
              <FormularioDiaSemAula hoje={hoje} />
            </Paper>
            {dias.length === 0 ? (
              <Text c="dimmed">Nenhum dia sem aula marcado.</Text>
            ) : (
              <Paper withBorder>
                {dias.map((dia, i) => (
                  <Group
                    key={dia.id}
                    justify="space-between"
                    wrap="nowrap"
                    p="sm"
                    style={
                      i > 0 ? { borderTop: '1px solid var(--mantine-color-gray-2)' } : undefined
                    }
                  >
                    <Stack gap={2}>
                      <Group gap={6}>
                        <Text fw={700} size="sm">
                          {formatarData(dia.data)}, {NOMES_DIAS[diaDaSemana(dia.data)]}
                        </Text>
                        <Badge size="sm" variant="light" color="yellow" tt="none">
                          {NOMES_TIPO_DIA[dia.tipo]}
                        </Badge>
                        {dia.data < hoje && (
                          <Badge size="sm" variant="light" color="gray" tt="none">
                            Passou
                          </Badge>
                        )}
                      </Group>
                      <Text size="xs" c="dimmed">
                        {dia.descricao ?? 'Sem descrição'}
                        {dia.creditos > 0 ? `. Deu ${dia.creditos} crédito(s) de reposição.` : ''}
                      </Text>
                    </Stack>
                    <BotaoRetirarDia diaId={dia.id} creditos={dia.creditos} />
                  </Group>
                ))}
              </Paper>
            )}
          </Stack>
        </TabsPanel>
      </Tabs>
    </Stack>
  );
}
