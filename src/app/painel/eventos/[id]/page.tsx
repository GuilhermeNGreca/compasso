import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { exigirPapel } from '@/lib/auth/sessao';
import { DetalheEvento } from '@/modules/eventos/components/DetalheEvento';
import {
  buscarEvento,
  listarParticipantes,
  opcoesDeParticipantes,
  podeGerenciar,
} from '@/modules/eventos/eventos.service';
import { resumoDoEvento } from '@/modules/financeiro/financeiro.service';

export const metadata: Metadata = { title: 'Evento' };

export default async function PaginaEvento(props: PageProps<'/painel/eventos/[id]'>) {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const { id } = await props.params;
  const { criado } = await props.searchParams;
  const quem = { professorId: null };
  const evento = await buscarEvento(escola.id, id, quem);
  if (!evento) notFound();
  const [participantes, opcoes, resumo] = await Promise.all([
    listarParticipantes(escola.id, id),
    opcoesDeParticipantes(escola.id, evento),
    resumoDoEvento(escola.id, id),
  ]);

  return (
    <DetalheEvento
      area="painel"
      evento={evento}
      participantes={participantes}
      opcoes={opcoes}
      resumo={resumo}
      podeGerenciar={podeGerenciar(evento, quem)}
      criado={criado === '1'}
    />
  );
}
