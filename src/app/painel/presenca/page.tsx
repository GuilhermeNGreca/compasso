import type { Metadata } from 'next';
import { EmConstrucao } from '@/components/ui/EmConstrucao';

export const metadata: Metadata = { title: 'Presença' };

export default function Pagina() {
  return (
    <EmConstrucao
      titulo="Presença"
      descricao="Aqui você vai ver as chamadas e agendar reposições."
    />
  );
}
