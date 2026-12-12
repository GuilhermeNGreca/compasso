import type { Metadata } from 'next';
import { EmConstrucao } from '@/components/ui/EmConstrucao';

export const metadata: Metadata = { title: 'Minhas turmas' };

export default function Pagina() {
  return (
    <EmConstrucao titulo="Minhas turmas" descricao="Aqui você vai ver suas turmas e horários." />
  );
}
