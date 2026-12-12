import type { Metadata } from 'next';
import { EmConstrucao } from '@/components/ui/EmConstrucao';

export const metadata: Metadata = { title: 'Configurações' };

export default function Pagina() {
  return (
    <EmConstrucao
      titulo="Configurações"
      descricao="Aqui você vai ajustar dados da escola, modalidades, regras e professores."
    />
  );
}
