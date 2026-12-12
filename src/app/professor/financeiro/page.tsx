import type { Metadata } from 'next';
import { EmConstrucao } from '@/components/ui/EmConstrucao';

export const metadata: Metadata = { title: 'Meu financeiro' };

export default function Pagina() {
  return (
    <EmConstrucao
      titulo="Meu financeiro"
      descricao="Aqui você vai acompanhar o que recebeu das suas turmas e eventos."
    />
  );
}
