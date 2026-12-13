'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { erro, sucesso, type EstadoAcao } from '@/lib/acoes';
import { exigirProfessor } from '@/modules/professores/acesso';
import { ErroPresenca, registrarChamada } from './presencas.service';

const chamadaSchema = z.object({
  turmaId: z.uuid('Turma inválida.'),
  data: z.iso.date('Data inválida.'),
});

/** Chamada feita pelo professor. Os campos de cada aluno vêm como "presenca_<alunoId>". */
export async function salvarChamada(_estado: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { usuario, escola, professor } = await exigirProfessor();
  const validacao = chamadaSchema.safeParse({
    turmaId: dados.get('turmaId'),
    data: dados.get('data'),
  });
  if (!validacao.success) return erro(validacao.error.issues[0]?.message ?? 'Confira os dados.');

  const marcacoes: { alunoId: string; situacao: 'PRESENTE' | 'FALTA' }[] = [];
  for (const [campo, valor] of dados.entries()) {
    if (!campo.startsWith('presenca_')) continue;
    const alunoId = z.uuid().safeParse(campo.slice('presenca_'.length));
    if (!alunoId.success || (valor !== 'PRESENTE' && valor !== 'FALTA'))
      return erro('Marcação inválida.');
    marcacoes.push({ alunoId: alunoId.data, situacao: valor });
  }

  try {
    const { presentes, faltas } = await registrarChamada(escola.id, {
      ...validacao.data,
      professorId: professor.id,
      registradoPorId: usuario.id,
      marcacoes,
    });
    revalidatePath('/professor/chamada');
    return sucesso(`Chamada salva: ${presentes} presente(s) e ${faltas} falta(s).`);
  } catch (e) {
    if (e instanceof ErroPresenca) return erro(e.message);
    throw e;
  }
}
