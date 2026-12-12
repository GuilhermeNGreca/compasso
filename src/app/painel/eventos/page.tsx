import type { Metadata } from 'next';
import { EmConstrucao } from '@/components/ui/EmConstrucao';

export const metadata: Metadata = { title: 'Eventos' };

export default function Pagina() {
  return (
    <EmConstrucao
      titulo="Eventos"
      descricao="Aqui você vai organizar espetáculos e eventos da escola."
    />
  );
}
