import { PainelShell } from '@/components/layout/PainelShell';
import { exigirPapel } from '@/lib/auth/sessao';

export default async function LayoutPainel({ children }: LayoutProps<'/painel'>) {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  return <PainelShell nomeEscola={escola.nome}>{children}</PainelShell>;
}
