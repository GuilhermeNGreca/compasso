import { buscarTurma } from '@/modules/turmas/turmas.service';
import type { DadosAviso } from './avisos.schemas';
import * as avisosRepository from './avisos.repository';

export class ErroAviso extends Error {}

type AvisoDoBanco = Awaited<ReturnType<typeof avisosRepository.listarAvisosDaEscola>>[number];

function paraLinha(aviso: AvisoDoBanco) {
  return {
    id: aviso.id,
    titulo: aviso.titulo,
    mensagem: aviso.mensagem,
    criadoEm: aviso.criadoEm,
    turma: aviso.turma?.nome ?? null,
    autor: aviso.autor.nome,
    autorId: aviso.autorId,
  };
}

export type LinhaAviso = ReturnType<typeof paraLinha>;

export async function listarAvisosParaTurmas(escolaId: string, turmaIds: string[]) {
  const avisos = await avisosRepository.listarAvisosParaTurmas(escolaId, turmaIds);
  return avisos.map(paraLinha);
}

export async function listarAvisosDaEscola(escolaId: string) {
  const avisos = await avisosRepository.listarAvisosDaEscola(escolaId);
  return avisos.map(paraLinha);
}

/**
 * Publica um aviso. `professorId` preenchido (área do professor): só para turmas
 * em que ele dá aula, nunca para a escola toda. Vazio: gestão da escola.
 */
export async function publicarAviso(
  escolaId: string,
  autorId: string,
  professorId: string | null,
  dados: DadosAviso,
) {
  if (dados.turmaId) {
    const turma = await buscarTurma(escolaId, dados.turmaId);
    if (!turma || !turma.ativa) throw new ErroAviso('Turma não encontrada.');
    if (professorId && turma.professorId !== professorId) {
      throw new ErroAviso('Você só pode avisar as suas turmas.');
    }
  } else if (professorId) {
    throw new ErroAviso('Escolha uma das suas turmas.');
  }
  await avisosRepository.criarAviso({ escolaId, autorId, ...dados });
}

/** Retira o aviso do ar. Professor só retira os avisos que ele mesmo escreveu. */
export async function retirarAviso(
  escolaId: string,
  avisoId: string,
  quem: { usuarioId: string; gestao: boolean },
) {
  const aviso = await avisosRepository.buscarAviso(escolaId, avisoId);
  if (!aviso) throw new ErroAviso('Aviso não encontrado.');
  if (!quem.gestao && aviso.autorId !== quem.usuarioId) {
    throw new ErroAviso('Você só pode retirar os seus avisos.');
  }
  await avisosRepository.arquivarAviso(escolaId, avisoId);
}
