import { Stack, Text, Title } from '@mantine/core';
import type { Metadata } from 'next';
import { exigirPapel } from '@/lib/auth/sessao';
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

  return (
    <Stack gap="md">
      <Title order={2}>Mensalidades</Title>
      {mensalidades.length === 0 && <Text c="dimmed">Nenhuma mensalidade por enquanto.</Text>}
      {mensalidades.map((mensalidade) => (
        <CartaoMensalidade key={mensalidade.id} mensalidade={mensalidade} />
      ))}
    </Stack>
  );
}
