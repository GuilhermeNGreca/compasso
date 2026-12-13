import { Alert, Grid, GridCol, Group, Paper, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import { IconCash, IconClock, IconReceipt, IconScale } from '@tabler/icons-react';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { StatCard } from '@/components/ui/StatCard';
import { BotaoLink, TextoLink } from '@/components/ui/Links';
import { hojeIso } from '@/lib/dayjs';
import { formatarData, formatarMoeda } from '@/lib/format';
import { FormularioDespesa } from '@/modules/financeiro/components/FormularioDespesa';
import type { resumoDoEvento } from '@/modules/financeiro/financeiro.service';
import { diaDaSemana, NOMES_DIAS } from '@/modules/turmas/horarios';
import { lancarDespesaDoEvento } from '../eventos.actions';
import type { LinhaEvento } from '../eventos.service';
import { AcaoEvento } from './AcaoEvento';
import { FormularioEvento } from './FormularioEvento';

type Resumo = Awaited<ReturnType<typeof resumoDoEvento>>;

/** Página do evento: participantes, dinheiro e despesas. Só o dono do evento altera. */
export function DetalheEvento({
  area,
  evento,
  participantes,
  opcoes,
  resumo,
  podeGerenciar,
  criado,
}: {
  area: 'painel' | 'professor';
  evento: LinhaEvento;
  participantes: { id: string; nome: string }[];
  opcoes: { alunos: { id: string; nome: string }[]; turmas: { id: string; nome: string }[] };
  resumo: Resumo;
  podeGerenciar: boolean;
  criado: boolean;
}) {
  const base = area === 'painel' ? '/painel/eventos' : '/professor/eventos';
  const pago = evento.valorCentavos > 0;
  const editavel = podeGerenciar && !evento.cancelado;
  const fora = opcoes.alunos.filter((a) => !participantes.some((p) => p.id === a.id));

  return (
    <Stack gap="lg">
      <div>
        <TextoLink href={base} size="sm">
          Voltar para eventos
        </TextoLink>
        <Title order={2} mt={4}>
          {evento.nome}
        </Title>
        <Text c="dimmed">
          {NOMES_DIAS[diaDaSemana(evento.data)]}, {formatarData(evento.data)} às {evento.hora}
          {evento.local ? `, ${evento.local}` : ''}.{' '}
          {pago
            ? `${formatarMoeda(evento.valorCentavos)} por aluno, vence em ${evento.vencimento ? formatarData(evento.vencimento) : ''}.`
            : 'Gratuito.'}
          {evento.donoDoDinheiro ? ` Evento de ${evento.donoDoDinheiro}.` : ''}
        </Text>
      </div>

      {criado && (
        <Alert color="green" variant="light">
          Evento criado. Agora adicione os participantes
          {pago ? ': cada um recebe a cobrança no portal.' : '.'}
        </Alert>
      )}
      {evento.cancelado && (
        <Alert color="gray" variant="light">
          Evento cancelado. As cobranças que estavam em aberto foram canceladas.
        </Alert>
      )}
      {!podeGerenciar && !evento.cancelado && (
        <Alert color="blue" variant="light">
          Este evento é de {evento.donoDoDinheiro}. Só o dono do evento pode alterá-lo.
        </Alert>
      )}

      {pago && (
        <SimpleGrid cols={{ base: 1, xs: 2, md: 4 }}>
          <StatCard
            titulo="Arrecadado"
            valor={formatarMoeda(resumo.arrecadado)}
            icone={<IconCash size={20} />}
            cor="green"
            detalhe={
              evento.donoDoDinheiro
                ? `${formatarMoeda(resumo.parteProfessor)} do professor, ${formatarMoeda(resumo.parteEscola)} da escola`
                : undefined
            }
          />
          <StatCard
            titulo="A receber"
            valor={formatarMoeda(resumo.aReceber)}
            icone={<IconClock size={20} />}
            cor="yellow"
          />
          <StatCard
            titulo="Despesas"
            valor={formatarMoeda(resumo.totalDespesas)}
            icone={<IconReceipt size={20} />}
            cor="red"
          />
          <StatCard
            titulo="Saldo"
            valor={formatarMoeda(resumo.saldo)}
            icone={<IconScale size={20} />}
            cor={resumo.saldo >= 0 ? 'green' : 'red'}
            detalhe="Arrecadado menos despesas"
          />
        </SimpleGrid>
      )}

      <Grid gap="lg">
        <GridCol span={{ base: 12, md: 7 }}>
          <Stack gap="xs">
            <Title order={4}>Participantes ({participantes.length})</Title>
            {editavel && (
              <Paper withBorder p="md">
                <Stack gap="sm">
                  <AcaoEvento
                    area={area}
                    eventoId={evento.id}
                    acao="adicionar"
                    rotulo="Adicionar"
                    opcoes={fora}
                    rotuloLista="Aluno"
                  />
                  <AcaoEvento
                    area={area}
                    eventoId={evento.id}
                    acao="turma"
                    rotulo="Adicionar turma"
                    opcoes={opcoes.turmas}
                    rotuloLista="Turma inteira"
                    variante="light"
                  />
                </Stack>
              </Paper>
            )}
            {participantes.length === 0 ? (
              <Text c="dimmed">Ninguém ainda.</Text>
            ) : (
              <Paper withBorder>
                {participantes.map((p, i) => {
                  const cobranca = resumo.porAluno.get(p.id);
                  const situacao = cobranca?.situacao;
                  return (
                    <Group
                      key={p.id}
                      justify="space-between"
                      wrap="nowrap"
                      p="sm"
                      style={
                        i > 0 ? { borderTop: '1px solid var(--mantine-color-gray-2)' } : undefined
                      }
                    >
                      <Text size="sm" fw={600}>
                        {p.nome}
                      </Text>
                      <Group gap="xs" wrap="nowrap">
                        {situacao && <StatusBadge situacao={situacao} />}
                        {/* Pagamento em mãos: a escola dá a baixa na tela da cobrança */}
                        {area === 'painel' && cobranca && situacao !== 'PAGA' && (
                          <BotaoLink
                            href={`/painel/financeiro/cobrancas/${cobranca.cobrancaId}`}
                            size="xs"
                            variant="light"
                          >
                            Receber
                          </BotaoLink>
                        )}
                        {editavel && situacao !== 'PAGA' && (
                          <AcaoEvento
                            area={area}
                            eventoId={evento.id}
                            acao="remover"
                            alvoId={p.id}
                            rotulo="Tirar"
                            variante="subtle"
                            cor="red"
                            confirmar={`Tirar ${p.nome} do evento?${pago ? ' A cobrança dele será cancelada.' : ''}`}
                          />
                        )}
                      </Group>
                    </Group>
                  );
                })}
              </Paper>
            )}
          </Stack>
        </GridCol>

        <GridCol span={{ base: 12, md: 5 }}>
          {editavel && (
            <Stack gap="lg">
              <Paper withBorder p="md">
                <Title order={4} mb="sm">
                  Dados do evento
                </Title>
                <FormularioEvento
                  area={area}
                  evento={evento}
                  cobrancaTravada={participantes.length > 0 && pago}
                />
              </Paper>
              <AcaoEvento
                area={area}
                eventoId={evento.id}
                acao="cancelar"
                rotulo="Cancelar evento"
                variante="default"
                cor="red"
                confirmar="Cancelar o evento? As cobranças ainda não pagas serão canceladas."
              />
            </Stack>
          )}
        </GridCol>
      </Grid>

      <Stack gap="xs">
        <Title order={4}>Despesas do evento</Title>
        {editavel && (
          <FormularioDespesa
            hoje={hojeIso()}
            lancar={lancarDespesaDoEvento}
            ocultos={{ area, eventoId: evento.id }}
          />
        )}
        {resumo.despesas.length === 0 ? (
          <Text c="dimmed">Nenhuma despesa lançada.</Text>
        ) : (
          <Paper withBorder>
            {resumo.despesas.map((d, i) => (
              <Group
                key={d.id}
                justify="space-between"
                wrap="nowrap"
                p="sm"
                style={i > 0 ? { borderTop: '1px solid var(--mantine-color-gray-2)' } : undefined}
              >
                <div>
                  <Text size="sm" fw={600}>
                    {d.descricao}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {formatarData(d.data)}, {d.categoria}
                  </Text>
                </div>
                <Text size="sm" fw={700}>
                  {formatarMoeda(d.valorCentavos)}
                </Text>
              </Group>
            ))}
          </Paper>
        )}
      </Stack>
    </Stack>
  );
}
