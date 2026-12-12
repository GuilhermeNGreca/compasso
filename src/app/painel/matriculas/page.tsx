import type { Metadata } from 'next';
import { EmConstrucao } from '@/components/ui/EmConstrucao';

export const metadata: Metadata = { title: 'Matrículas' };

export default function Pagina() {
  return (
    <EmConstrucao
      titulo="Matrículas"
      descricao="Aqui você vai matricular, trancar, trocar de turma e reativar alunos."
    />
  );
}
