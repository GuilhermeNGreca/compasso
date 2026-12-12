import { Text } from '@mantine/core';
import type { Metadata } from 'next';
import { TextoLink } from '@/components/ui/Links';
import { TelaAcesso } from '@/components/layout/TelaAcesso';
import { FormularioLogin } from '@/modules/usuarios/components/FormularioLogin';

export const metadata: Metadata = { title: 'Área do aluno' };

export default function PaginaEntrarPortal() {
  return (
    <TelaAcesso
      titulo="Área do aluno e do responsável"
      descricao="Use o e-mail e a senha que a escola enviou para você."
      rodape={
        <Text size="sm">
          Trabalha na escola?{' '}
          <TextoLink href="/entrar" fw={600}>
            Entrar como equipe
          </TextoLink>
        </Text>
      }
    >
      <FormularioLogin />
    </TelaAcesso>
  );
}
