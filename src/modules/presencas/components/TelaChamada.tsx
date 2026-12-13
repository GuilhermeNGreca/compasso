import { Alert, Group, Paper, Stack, Text } from '@mantine/core';
import { BotaoLink } from '@/components/ui/Links';
import type { EstadoAcao } from '@/lib/acoes';
import { formatarData } from '@/lib/format';
import { diaDaSemana, NOMES_DIAS } from '@/modules/turmas/horarios';
import type { ChamadaAberta } from '../presencas.service';
import { FormularioChamada } from './FormularioChamada';

function nomeDaData(data: string) {
  return `${NOMES_DIAS[diaDaSemana(data)]}, ${formatarData(data).slice(0, 5)}`;
}

/**
 * Escolha de turma e dia + lista da chamada. Usada pelo professor e pela gestão.
 * `endereco` é a página atual (os links acrescentam ?turma= e &data=).
 */
export function TelaChamada({
  endereco,
  turmas,
  chamada,
  problema,
  salvar,
}: {
  endereco: string;
  turmas: { id: string; nome: string }[];
  chamada: ChamadaAberta | null;
  problema: string | null;
  salvar: (estado: EstadoAcao, dados: FormData) => Promise<EstadoAcao>;
}) {
  return (
    <Stack gap="lg">
      <Group gap="xs">
        {turmas.map((t) => (
          <BotaoLink
            key={t.id}
            href={`${endereco}?turma=${t.id}`}
            size="xs"
            variant={chamada?.turma.id === t.id ? 'filled' : 'default'}
          >
            {t.nome}
          </BotaoLink>
        ))}
      </Group>
      {turmas.length === 0 && <Text c="dimmed">Nenhuma turma ativa.</Text>}

      {problema && (
        <Alert color="red" variant="light">
          {problema}
        </Alert>
      )}

      {chamada && (
        <Stack gap="md" maw={640}>
          <Paper withBorder p="md">
            <Text fw={700} mb="xs">
              {chamada.turma.nome}: dia da aula
            </Text>
            <Group gap="xs">
              {chamada.datas.map((d) => (
                <BotaoLink
                  key={d}
                  href={`${endereco}?turma=${chamada.turma.id}&data=${d}`}
                  size="xs"
                  variant={d === chamada.data ? 'light' : 'subtle'}
                >
                  {nomeDaData(d)}
                </BotaoLink>
              ))}
            </Group>
            {chamada.datas.length === 0 && (
              <Text size="sm" c="dimmed">
                Esta turma ainda não teve aula.
              </Text>
            )}
          </Paper>

          {chamada.data && (
            <>
              {chamada.experimentais.length > 0 && (
                <Alert color="yellow" variant="light">
                  Aula experimental neste dia: {chamada.experimentais.join(', ')}.
                </Alert>
              )}
              <Text size="sm" c="dimmed">
                {chamada.jaFeita
                  ? `Chamada de ${nomeDaData(chamada.data)} já feita. Você pode corrigir e salvar de novo.`
                  : `Chamada de ${nomeDaData(chamada.data)}. Todos começam como presentes: marque as faltas.`}
              </Text>
              {chamada.alunos.length === 0 ? (
                <Text c="dimmed">Nenhum aluno matriculado nesta turma.</Text>
              ) : (
                <FormularioChamada
                  key={chamada.data}
                  turmaId={chamada.turma.id}
                  data={chamada.data}
                  alunos={chamada.alunos}
                  salvar={salvar}
                />
              )}
            </>
          )}
        </Stack>
      )}
    </Stack>
  );
}
