import type { Metadata } from 'next';
import { EmConstrucao } from '@/components/ui/EmConstrucao';

export const metadata: Metadata = { title: 'Chamada' };

export default function Pagina() {
  return (
    <EmConstrucao
      titulo="Chamada"
      descricao="Aqui você vai registrar a presença dos alunos em cada aula."
    />
  );
}
