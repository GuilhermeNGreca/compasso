import type { Metadata } from 'next';
import { EmConstrucao } from '@/components/ui/EmConstrucao';

export const metadata: Metadata = { title: 'Financeiro' };

export default function Pagina() {
  return (
    <EmConstrucao
      titulo="Financeiro"
      descricao="Aqui você vai acompanhar mensalidades, despesas e a receita da escola e dos independentes."
    />
  );
}
