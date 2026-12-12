import * as professoresRepository from './professores.repository';

export function buscarProfessorDoUsuario(escolaId: string, usuarioId: string) {
  return professoresRepository.buscarProfessorDoUsuario(escolaId, usuarioId);
}
