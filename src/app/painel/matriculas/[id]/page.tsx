import {
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Timeline,
  TimelineItem,
  Title,
} from '@mantine/core';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TextoLink } from '@/components/ui/Links';
import { exigirPapel } from '@/lib/auth/sessao';
import { dayjs, FUSO_HORARIO } from '@/lib/dayjs';
import { formatarData, formatarMoeda } from '@/lib/format';
import { AcoesMatricula } from '@/modules/matriculas/components/AcoesMatricula';
import { StatusMatricula } from '@/modules/matriculas/components/StatusMatricula';
import { buscarMatricula, opcoesDeMatricula } from '@/modules/matriculas/matriculas.service';

export const metadata: Metadata = { title: 'Matrícula' };

const NOMES_HISTORICO = {
  CRIADA: 'Matrícula feita',
  TRANCADA: 'Trancada',
  DESTRANCADA: 'Destrancada',
  TROCA_TURMA: 'Troca de turma',
  CANCELADA: 'Cancelada',
  REATIVADA: 'Reativada',
} as const;

function Dado({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div>
      <Text size="xs" c="dimmed">
        {rotulo}
      </Text>
      <Text fw={600}>{valor}</Text>
    </div>
  );
}

export default async function PaginaMatricula(props: PageProps<'/painel/matriculas/[id]'>) {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const { id } = await props.params;
  const [matricula, opcoes] = await Promise.all([
    buscarMatricula(escola.id, id),
    opcoesDeMatricula(escola.id),
  ]);
  if (!matricula) notFound();

  // Troca de turma: só turmas do mesmo dono do dinheiro
  const turmasParaTroca = opcoes.turmas.filter(
    (t) => t.professorDonoId === matricula.turma.professorDonoId,
  );

  return (
    <Stack gap="lg">
      <div>
        <TextoLink href="/painel/matriculas" size="sm">
          Voltar para matrículas
        </TextoLink>
        <Group gap="sm" mt={4}>
          <Title order={2}>{matricula.aluno.nome}</Title>
          <StatusMatricula status={matricula.status} />
        </Group>
        <Text c="dimmed">{matricula.turma.nome}</Text>
      </div>

      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
        <Stack gap="md">
          <Paper withBorder p="md">
            <SimpleGrid cols={2} spacing="md">
              <Dado rotulo="Plano" valor={matricula.plano.nome} />
              <Dado
                rotulo="Mensalidade"
                valor={formatarMoeda(matricula.valorCentavos - matricula.descontoCentavos)}
              />
              <Dado
                rotulo="Valor do plano na matrícula"
                valor={formatarMoeda(matricula.valorCentavos)}
              />
              <Dado
                rotulo="Desconto"
                valor={
                  matricula.descontoCentavos ? formatarMoeda(matricula.descontoCentavos) : 'Nenhum'
                }
              />
              <Dado rotulo="Vencimento" valor={`Todo dia ${matricula.diaVencimento}`} />
              <Dado rotulo="Início" valor={formatarData(matricula.dataInicio)} />
              {matricula.dataFim && <Dado rotulo="Saída" valor={formatarData(matricula.dataFim)} />}
            </SimpleGrid>
            <Group gap="md" mt="md">
              <TextoLink href={`/painel/alunos/${matricula.aluno.id}`} size="sm">
                Ver cadastro do aluno
              </TextoLink>
              {matricula.matriculaAnteriorId && (
                <TextoLink href={`/painel/matriculas/${matricula.matriculaAnteriorId}`} size="sm">
                  Ver matrícula anterior
                </TextoLink>
              )}
            </Group>
          </Paper>

          <AcoesMatricula matricula={matricula} turmas={turmasParaTroca} />
        </Stack>

        <Paper withBorder p="md">
          <Title order={4} mb="md">
            Histórico
          </Title>
          <Timeline active={matricula.historico.length} bulletSize={14} lineWidth={2}>
            {matricula.historico.map((h) => (
              <TimelineItem key={h.id} title={NOMES_HISTORICO[h.tipo]}>
                {h.detalhes && (
                  <Text size="sm" c="dimmed">
                    {h.detalhes}
                  </Text>
                )}
                <Text size="xs" c="dimmed" mt={2}>
                  {dayjs(h.criadoEm).tz(FUSO_HORARIO).format('DD/MM/YYYY [às] HH:mm')}
                  {h.feitoPor ? `, por ${h.feitoPor}` : ''}
                </Text>
              </TimelineItem>
            ))}
          </Timeline>
          {matricula.historico.length === 0 && (
            <Text size="sm" c="dimmed">
              Sem registros.
            </Text>
          )}
        </Paper>
      </SimpleGrid>
    </Stack>
  );
}
