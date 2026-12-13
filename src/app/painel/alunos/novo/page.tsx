import { Stack, Text, Title } from '@mantine/core';
import type { Metadata } from 'next';
import { z } from 'zod';
import { formatarTelefone } from '@/lib/format';
import { buscarLead } from '@/modules/leads/leads.service';
import { exigirPapel } from '@/lib/auth/sessao';
import { listarResponsaveis } from '@/modules/alunos/alunos.service';
import { FormularioNovoAluno } from '@/modules/alunos/components/FormularioNovoAluno';

export const metadata: Metadata = { title: 'Novo aluno' };

export default async function PaginaNovoAluno(props: PageProps<'/painel/alunos/novo'>) {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const { lead: leadId } = await props.searchParams;
  const responsaveis = await listarResponsaveis(escola.id);
  // Vindo dos leads: começa com os dados do interessado
  const lead =
    typeof leadId === 'string' && z.uuid().safeParse(leadId).success
      ? await buscarLead(escola.id, leadId)
      : null;
  const inicio =
    lead && lead.status !== 'MATRICULADO'
      ? {
          leadId: lead.id,
          nome: lead.nome,
          telefone: lead.telefone ? formatarTelefone(lead.telefone) : '',
          email: lead.email ?? '',
        }
      : null;

  return (
    <Stack gap="lg">
      <div>
        <Title order={2}>Novo aluno</Title>
        <Text c="dimmed">
          {inicio
            ? `Dados de ${inicio.nome}, vindos dos leads. Se o interessado é o responsável, ajuste os campos.`
            : 'Cadastre o aluno e o responsável juntos. A matrícula vem depois.'}
        </Text>
      </div>
      <FormularioNovoAluno responsaveis={responsaveis} inicio={inicio} />
    </Stack>
  );
}
