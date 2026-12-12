import { PainelShell } from '@/components/layout/PainelShell';

export default function LayoutPainel({ children }: LayoutProps<'/painel'>) {
  return <PainelShell>{children}</PainelShell>;
}
