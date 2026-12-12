import { AdminShell } from '@/components/layout/AdminShell';

export default function LayoutAdmin({ children }: LayoutProps<'/admin'>) {
  return <AdminShell>{children}</AdminShell>;
}
