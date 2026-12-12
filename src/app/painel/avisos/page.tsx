import type { Metadata } from 'next';
import { EmConstrucao } from '@/components/ui/EmConstrucao';

export const metadata: Metadata = { title: 'Avisos' };

export default function Pagina() {
  return (
    <EmConstrucao
      titulo="Avisos"
      descricao="Aqui você vai enviar avisos para a escola toda ou para uma turma."
    />
  );
}
