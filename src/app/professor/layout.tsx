import { ProfessorShell } from '@/components/layout/ProfessorShell';

export default function LayoutProfessor({ children }: LayoutProps<'/professor'>) {
  return <ProfessorShell>{children}</ProfessorShell>;
}
