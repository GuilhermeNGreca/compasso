'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { erro, sucesso, type EstadoAcao } from '@/lib/acoes';
import { exigirPapel } from '@/lib/auth/sessao';
import { exigirProfessor } from '@/modules/professores/acesso';
import { avisoSchema } from './avisos.schemas';
import { ErroAviso, publicarAviso, retirarAviso } from './avisos.service';

function revalidar() {
  revalidatePath('/painel/avisos');
  revalidatePath('/professor/avisos');
  revalidatePath('/portal/avisos');
}

function lerAviso(dados: FormData) {
  return avisoSchema.safeParse({
    titulo: String(dados.get('titulo') ?? ''),
    mensagem: String(dados.get('mensagem') ?? ''),
    turmaId: String(dados.get('turmaId') ?? ''),
  });
}

async function publicar(
  escolaId: string,
  autorId: string,
  professorId: string | null,
  dados: FormData,
): Promise<EstadoAcao> {
  const validacao = lerAviso(dados);
  if (!validacao.success) return erro(validacao.error.issues[0]?.message ?? 'Confira os dados.');
  try {
    await publicarAviso(escolaId, autorId, professorId, validacao.data);
  } catch (e) {
    if (e instanceof ErroAviso) return erro(e.message);
    throw e;
  }
  revalidar();
  return sucesso('Aviso publicado.');
}

export async function publicarAvisoDaEscola(
  _estado: EstadoAcao,
  dados: FormData,
): Promise<EstadoAcao> {
  const { usuario, escola } = await exigirPapel(['DONO', 'GESTOR']);
  return publicar(escola.id, usuario.id, null, dados);
}

export async function publicarAvisoDoProfessor(
  _estado: EstadoAcao,
  dados: FormData,
): Promise<EstadoAcao> {
  const { usuario, escola, professor } = await exigirProfessor();
  return publicar(escola.id, usuario.id, professor.id, dados);
}

async function retirar(escolaId: string, usuarioId: string, gestao: boolean, dados: FormData) {
  const id = z.uuid().safeParse(dados.get('avisoId'));
  if (!id.success) return erro('Aviso inválido.');
  try {
    await retirarAviso(escolaId, id.data, { usuarioId, gestao });
  } catch (e) {
    if (e instanceof ErroAviso) return erro(e.message);
    throw e;
  }
  revalidar();
  return sucesso('Aviso retirado.');
}

export async function retirarAvisoDaEscola(
  _estado: EstadoAcao,
  dados: FormData,
): Promise<EstadoAcao> {
  const { usuario, escola } = await exigirPapel(['DONO', 'GESTOR']);
  return retirar(escola.id, usuario.id, true, dados);
}

export async function retirarAvisoDoProfessor(
  _estado: EstadoAcao,
  dados: FormData,
): Promise<EstadoAcao> {
  const { usuario, escola } = await exigirProfessor();
  return retirar(escola.id, usuario.id, false, dados);
}
