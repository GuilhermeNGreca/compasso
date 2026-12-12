import type { ReactNode } from 'react';
import { PortalShell } from '@/components/layout/PortalShell';
import { exigirPapel } from '@/lib/auth/sessao';

export default async function LayoutPortal({ children }: { children: ReactNode }) {
  const { escola } = await exigirPapel(['ALUNO', 'RESPONSAVEL']);
  return <PortalShell nomeEscola={escola.nome}>{children}</PortalShell>;
}
