import type { ReactNode } from 'react';
import { PortalShell } from '@/components/layout/PortalShell';

export default function LayoutPortal({ children }: { children: ReactNode }) {
  return <PortalShell nomeEscola="Escola Ginga">{children}</PortalShell>;
}
