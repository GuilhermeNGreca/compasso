import type { Metadata } from 'next';
import { EmConstrucao } from '@/components/ui/EmConstrucao';

export const metadata: Metadata = { title: 'Turmas' };

export default function Pagina() {
  return (
    <EmConstrucao
      titulo="Turmas"
      descricao="Aqui você vai criar turmas, definir horários, professor e capacidade."
    />
  );
}
