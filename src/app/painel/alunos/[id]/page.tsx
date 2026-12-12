import { Badge, Group, List, ListItem, Paper, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BotaoLink, TextoLink } from '@/components/ui/Links';
import { exigirPapel } from '@/lib/auth/sessao';
import { formatarCpf, formatarData, formatarTelefone } from '@/lib/format';
import { buscarAlunoDetalhado } from '@/modules/alunos/alunos.service';
import { StatusMatricula } from '@/modules/matriculas/components/StatusMatricula';
import { BotaoStatusAluno, FormularioDadosAluno } from '@/modules/alunos/components/DadosDoAluno';

export const metadata: Metadata = { title: 'Aluno' };

export default async function PaginaAluno(props: PageProps<'/painel/alunos/[id]'>) {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const { id } = await props.params;
  const aluno = await buscarAlunoDetalhado(escola.id, id);
  if (!aluno) notFound();

  return (
    <Stack gap="lg">
      <div>
        <TextoLink href="/painel/alunos" size="sm">
          Voltar para alunos
        </TextoLink>
        <Group justify="space-between" mt={4}>
          <Group gap="sm">
            <Title order={2}>{aluno.nome}</Title>
            {aluno.status === 'INATIVO' && (
              <Badge color="gray" variant="light" tt="none">
                Inativo
              </Badge>
            )}
          </Group>
          <BotaoStatusAluno aluno={aluno} />
        </Group>
      </div>

      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
        <FormularioDadosAluno aluno={aluno} />

        <Stack gap="md">
          <Paper withBorder p="md">
            <Title order={4} mb="xs">
              Responsável
            </Title>
            {aluno.responsavel ? (
              <Stack gap={2}>
                <Text fw={700}>{aluno.responsavel.nome}</Text>
                {aluno.responsavel.cpf && (
                  <Text size="sm">CPF {formatarCpf(aluno.responsavel.cpf)}</Text>
                )}
                {aluno.responsavel.telefone && (
                  <Text size="sm">{formatarTelefone(aluno.responsavel.telefone)}</Text>
                )}
                <Text size="sm">{aluno.responsavel.email ?? 'Sem e-mail'}</Text>
                <Text size="sm" c="dimmed">
                  {aluno.responsavel.temAcessoPortal
                    ? 'Tem acesso ao portal.'
                    : 'Sem acesso ao portal.'}
                </Text>
              </Stack>
            ) : (
              <Text c="dimmed">Aluno sem responsável (maior de idade).</Text>
            )}

            {aluno.irmaos.length > 0 && (
              <>
                <Title order={5} mt="md" mb={4}>
                  Irmãos
                </Title>
                <List size="sm">
                  {aluno.irmaos.map((irmao) => (
                    <ListItem key={irmao.id}>
                      <TextoLink href={`/painel/alunos/${irmao.id}`} size="sm">
                        {irmao.nome}
                      </TextoLink>
                      {irmao.status === 'INATIVO' ? ' (inativo)' : ''}
                    </ListItem>
                  ))}
                </List>
              </>
            )}
          </Paper>

          <Paper withBorder p="md">
            <Group justify="space-between" mb="xs">
              <Title order={4}>Matrículas</Title>
              {aluno.status === 'ATIVO' && (
                <BotaoLink
                  href={`/painel/matriculas/nova?alunoId=${aluno.id}`}
                  size="xs"
                  variant="light"
                >
                  Matricular
                </BotaoLink>
              )}
            </Group>
            {aluno.matriculas.length === 0 && (
              <Text c="dimmed" size="sm">
                Nenhuma matrícula ainda.
              </Text>
            )}
            <Stack gap="xs">
              {aluno.matriculas.map((matricula) => (
                <Group key={matricula.id} justify="space-between" wrap="nowrap">
                  <div>
                    <TextoLink href={`/painel/matriculas/${matricula.id}`} fw={600} c="inherit">
                      {matricula.turma}
                    </TextoLink>
                    <Text size="xs" c="dimmed">
                      Desde {formatarData(matricula.dataInicio)}
                    </Text>
                  </div>
                  <StatusMatricula status={matricula.status} />
                </Group>
              ))}
            </Stack>
          </Paper>
        </Stack>
      </SimpleGrid>
    </Stack>
  );
}
