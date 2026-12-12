import { Text } from '@mantine/core';
import type { Metadata } from 'next';
import { TextoLink } from '@/components/ui/Links';
import { TelaAcesso } from '@/components/layout/TelaAcesso';
import { FormularioLogin } from '@/modules/usuarios/components/FormularioLogin';

export const metadata: Metadata = { title: 'Entrar' };

export default function PaginaEntrar() {
  return (
    <TelaAcesso
      titulo="Entrar"
      descricao="Para donos, gestores e professores."
      rodape={
        <Text size="sm">
          É aluno ou responsável?{' '}
          <TextoLink href="/portal/entrar" fw={600}>
            Acesse a área do aluno
          </TextoLink>
        </Text>
      }
    >
      <FormularioLogin />
    </TelaAcesso>
  );
}
