import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DetalheEvento } from '@/modules/eventos/components/DetalheEvento';
import {
  buscarEvento,
  listarParticipantes,
  opcoesDeParticipantes,
  podeGerenciar,
} from '@/modules/eventos/eventos.service';
import { resumoDoEvento } from '@/modules/financeiro/financeiro.service';
import { exigirProfessor } from '@/modules/professores/acesso';

export const metadata: Metadata = { title: 'Evento' };

export default async function PaginaMeuEvento(props: PageProps<'/professor/eventos/[id]'>) {
  const { escola, professor } = await exigirProfessor({ soIndependente: true });
  const { id } = await props.params;
  const { criado } = await props.searchParams;
  const quem = { professorId: professor.id };
  // Só os eventos dele: o de outra pessoa dá "não encontrado"
  const evento = await buscarEvento(escola.id, id, quem);
  if (!evento) notFound();
  const [participantes, opcoes, resumo] = await Promise.all([
    listarParticipantes(escola.id, id),
    opcoesDeParticipantes(escola.id, evento),
    resumoDoEvento(escola.id, id),
  ]);

  return (
    <DetalheEvento
      area="professor"
      evento={evento}
      participantes={participantes}
      opcoes={opcoes}
      resumo={resumo}
      podeGerenciar={podeGerenciar(evento, quem)}
      criado={criado === '1'}
    />
  );
}
