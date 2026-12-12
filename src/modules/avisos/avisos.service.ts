import * as avisosRepository from './avisos.repository';

export async function listarAvisosParaTurmas(escolaId: string, turmaIds: string[]) {
  const avisos = await avisosRepository.listarAvisosParaTurmas(escolaId, turmaIds);
  return avisos.map((aviso) => ({
    id: aviso.id,
    titulo: aviso.titulo,
    mensagem: aviso.mensagem,
    criadoEm: aviso.criadoEm,
    turma: aviso.turma?.nome ?? null,
  }));
}
