import type { Metadata } from 'next';
import { EmConstrucao } from '@/components/ui/EmConstrucao';

export const metadata: Metadata = { title: 'Despesas' };

export default function Pagina() {
  return (
    <EmConstrucao titulo="Despesas" descricao="Aqui você vai lançar as despesas das suas turmas." />
  );
}
