import { Text } from '@mantine/core';
import type { Metadata } from 'next';
import { TextoLink } from '@/components/ui/Links';
import { TelaAcesso } from '@/components/layout/TelaAcesso';
import { FormularioCadastroEscola } from '@/modules/escolas/components/FormularioCadastroEscola';

export const metadata: Metadata = { title: 'Cadastrar escola' };

export default function PaginaCadastro() {
  return (
    <TelaAcesso
      titulo="Cadastre sua escola"
      descricao="Você entra como dono e depois cadastra professores, turmas e alunos."
      rodape={
        <Text size="sm">
          Já tem conta?{' '}
          <TextoLink href="/entrar" fw={600}>
            Entrar
          </TextoLink>
        </Text>
      }
    >
      <FormularioCadastroEscola />
    </TelaAcesso>
  );
}
