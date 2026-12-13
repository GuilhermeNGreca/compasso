'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { erro, sucesso, type EstadoAcao } from '@/lib/acoes';
import { exigirPapel } from '@/lib/auth/sessao';
import { exigirProfessor } from '@/modules/professores/acesso';
import { ErroReposicao } from '@/modules/reposicoes/reposicoes.service';
import { ErroPresenca, registrarChamada } from './presencas.service';

const chamadaSchema = z.object({
  turmaId: z.uuid('Turma inválida.'),
  data: z.iso.date('Data inválida.'),
});

/** Lê o formulário da chamada. Os campos de cada aluno vêm como "presenca_<alunoId>". */
type ChamadaLida =
  | { ok: false; erro: string }
  | {
      ok: true;
      turmaId: string;
      data: string;
      marcacoes: { alunoId: string; situacao: 'PRESENTE' | 'FALTA' }[];
    };

function lerChamada(dados: FormData): ChamadaLida {
  const validacao = chamadaSchema.safeParse({
    turmaId: dados.get('turmaId'),
    data: dados.get('data'),
  });
  if (!validacao.success)
    return { ok: false, erro: validacao.error.issues[0]?.message ?? 'Confira os dados.' };

  const marcacoes: { alunoId: string; situacao: 'PRESENTE' | 'FALTA' }[] = [];
  for (const [campo, valor] of dados.entries()) {
    if (!campo.startsWith('presenca_')) continue;
    const alunoId = z.uuid().safeParse(campo.slice('presenca_'.length));
    if (!alunoId.success || (valor !== 'PRESENTE' && valor !== 'FALTA')) {
      return { ok: false, erro: 'Marcação inválida.' };
    }
    marcacoes.push({ alunoId: alunoId.data, situacao: valor });
  }
  return { ok: true, ...validacao.data, marcacoes };
}

async function gravar(
  escolaId: string,
  professorId: string | null,
  registradoPorId: string,
  dados: FormData,
): Promise<EstadoAcao> {
  const lido = lerChamada(dados);
  if (!lido.ok) return erro(lido.erro);
  const { turmaId, data, marcacoes } = lido;
  try {
    const r = await registrarChamada(escolaId, {
      turmaId,
      data,
      marcacoes,
      professorId,
      registradoPorId,
    });
    revalidatePath('/professor/chamada');
    revalidatePath('/painel/presenca');
    let mensagem = `Chamada salva: ${r.presentes} presente(s) e ${r.faltas} falta(s).`;
    if (r.creditos > 0) mensagem += ` ${r.creditos} crédito(s) de reposição gerado(s).`;
    if (r.semCredito > 0) mensagem += ` ${r.semCredito} falta(s) sem crédito (limite do mês).`;
    return sucesso(mensagem);
  } catch (e) {
    if (e instanceof ErroPresenca || e instanceof ErroReposicao) return erro(e.message);
    throw e;
  }
}

/** Chamada feita pelo professor: só nas turmas em que ele dá aula. */
export async function salvarChamada(_estado: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { usuario, escola, professor } = await exigirProfessor();
  return gravar(escola.id, professor.id, usuario.id, dados);
}

/** Chamada feita pela gestão da escola: qualquer turma. */
export async function salvarChamadaDaEscola(
  _estado: EstadoAcao,
  dados: FormData,
): Promise<EstadoAcao> {
  const { usuario, escola } = await exigirPapel(['DONO', 'GESTOR']);
  return gravar(escola.id, null, usuario.id, dados);
}
