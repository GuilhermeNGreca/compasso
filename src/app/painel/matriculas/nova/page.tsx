import { Alert, List, ListItem, Stack, Text, Title } from '@mantine/core';
import { IconAlertTriangle } from '@tabler/icons-react';
import type { Metadata } from 'next';
import { exigirPapel } from '@/lib/auth/sessao';
import { hojeIso } from '@/lib/dayjs';
import { FormularioMatricula } from '@/modules/matriculas/components/FormularioMatricula';
import {
  ErroMatricula,
  opcoesDeMatricula,
  prepararReativacao,
} from '@/modules/matriculas/matriculas.service';

export const metadata: Metadata = { title: 'Nova matrícula' };

/** Lê um parâmetro da URL que precisa ser um id (uuid). */
function idDaUrl(valor: string | string[] | undefined) {
  return typeof valor === 'string' && /^[0-9a-f-]{36}$/.test(valor) ? valor : null;
}

export default async function PaginaNovaMatricula(props: PageProps<'/painel/matriculas/nova'>) {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const parametros = await props.searchParams;
  const reativarId = idDaUrl(parametros.reativar);
  const opcoes = await opcoesDeMatricula(escola.id);

  let reativacao: Awaited<ReturnType<typeof prepararReativacao>> | null = null;
  let problema: string | null = null;
  if (reativarId) {
    try {
      reativacao = await prepararReativacao(escola.id, reativarId);
    } catch (e) {
      if (!(e instanceof ErroMatricula)) throw e;
      problema = e.message;
    }
  }

  const sugestao = reativacao?.sugestao ?? {
    alunoId: idDaUrl(parametros.alunoId),
    turmaId: null,
    planoId: null,
    diaVencimento: 10,
    descontoCentavos: 0,
  };

  return (
    <Stack gap="lg">
      <div>
        <Title order={2}>{reativarId ? 'Reativar matrícula' : 'Nova matrícula'}</Title>
        <Text c="dimmed">
          {reativarId
            ? 'Uma matrícula nova, ligada à anterior. Os dados vêm preenchidos e podem ser mudados.'
            : 'O valor do plano é copiado para a matrícula agora.'}
        </Text>
      </div>

      {problema && (
        <Alert color="red" variant="light" maw={720}>
          {problema}
        </Alert>
      )}

      {reativacao && reativacao.avisos.length > 0 && (
        <Alert
          color="yellow"
          variant="light"
          title="Antes de reativar"
          icon={<IconAlertTriangle size={18} />}
          maw={720}
        >
          <List size="sm">
            {reativacao.avisos.map((aviso) => (
              <ListItem key={aviso}>{aviso}</ListItem>
            ))}
          </List>
        </Alert>
      )}

      {!problema && (
        <FormularioMatricula
          opcoes={opcoes}
          sugestao={sugestao}
          anteriorId={reativacao?.anteriorId ?? null}
          hoje={hojeIso()}
        />
      )}
    </Stack>
  );
}
