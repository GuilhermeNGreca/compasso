import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { TelaAcesso } from '@/components/layout/TelaAcesso';
import { obterUsuarioAtual } from '@/lib/auth/sessao';
import { FormularioTrocarSenha } from '@/modules/usuarios/components/FormularioTrocarSenha';

export const metadata: Metadata = { title: 'Criar nova senha' };

export default async function PaginaTrocarSenha() {
  const usuario = await obterUsuarioAtual();
  if (!usuario) redirect('/entrar');

  return (
    <TelaAcesso
      titulo="Crie sua senha"
      descricao="No primeiro acesso, troque a senha provisória por uma que só você saiba."
    >
      <FormularioTrocarSenha />
    </TelaAcesso>
  );
}
