import { redirect } from 'next/navigation';
import { ProfessorShell } from '@/components/layout/ProfessorShell';
import { exigirPapel } from '@/lib/auth/sessao';
import { buscarProfessorDoUsuario } from '@/modules/professores/professores.service';

export default async function LayoutProfessor({ children }: LayoutProps<'/professor'>) {
  const { usuario, escola } = await exigirPapel(['PROFESSOR']);
  const professor = await buscarProfessorDoUsuario(escola.id, usuario.id);
  if (!professor) redirect('/escolher-area');

  return (
    <ProfessorShell nomeEscola={escola.nome} independente={professor.tipo === 'INDEPENDENTE'}>
      {children}
    </ProfessorShell>
  );
}
