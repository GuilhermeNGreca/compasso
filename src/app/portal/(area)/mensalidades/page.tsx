import { Group, Paper, Stack, Text, Title } from '@mantine/core';
import type { Metadata } from 'next';
import { exigirPapel } from '@/lib/auth/sessao';
import { formatarData, formatarMoeda } from '@/lib/format';
import { listarAlunosDoUsuario } from '@/modules/alunos/alunos.service';
import { CartaoMensalidade } from '@/modules/financeiro/components/CartaoMensalidade';
import { listarMensalidadesDosAlunos } from '@/modules/financeiro/financeiro.service';

export const metadata: Metadata = { title: 'Mensalidades' };

export default async function PaginaMensalidades() {
  const { usuario, escola } = await exigirPapel(['ALUNO', 'RESPONSAVEL']);
  const alunos = await listarAlunosDoUsuario(escola.id, usuario.id);
  const mensalidades = await listarMensalidadesDosAlunos(
    escola.id,
    alunos.map((a) => a.id),
  );
  // Em aberto: da mais antiga para a mais nova (a mais urgente primeiro)
  const emAberto = mensalidades.filter((m) => m.pagamento === null).reverse();
  const pagas = mensalidades.filter((m) => m.pagamento !== null);
  const variosAlunos = alunos.length > 1;

  return (
    <Stack gap="lg">
      <Title order={2}>Mensalidades</Title>

      <Stack gap="xs">
        <Title order={4}>Em aberto</Title>
        {emAberto.length === 0 && <Text c="dimmed">Tudo pago por aqui.</Text>}
        {emAberto.map((mensalidade) => (
          <CartaoMensalidade key={mensalidade.id} mensalidade={mensalidade} />
        ))}
      </Stack>

      <Stack gap="xs">
        <Title order={4}>Histórico de pagamentos</Title>
        {pagas.length === 0 && <Text c="dimmed">Nenhum pagamento ainda.</Text>}
        {pagas.length > 0 && (
          <Paper withBorder>
            {pagas.map((m, i) => (
              <Group
                key={m.id}
                justify="space-between"
                wrap="nowrap"
                p="sm"
                style={i > 0 ? { borderTop: '1px solid var(--mantine-color-gray-2)' } : undefined}
              >
                <div>
                  <Text size="sm" fw={600}>
                    {m.descricao}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {variosAlunos ? `${m.aluno}. ` : ''}Pago em{' '}
                    {m.pagamento ? formatarData(m.pagamento.pagoEm) : ''}
                    {m.pagamento?.metodo ? `, ${m.pagamento.metodo}` : ''}
                  </Text>
                </div>
                <Text size="sm" fw={700} style={{ flexShrink: 0 }}>
                  {formatarMoeda(m.pagamento?.valorPagoCentavos ?? m.valorCentavos)}
                </Text>
              </Group>
            ))}
          </Paper>
        )}
      </Stack>
    </Stack>
  );
}
