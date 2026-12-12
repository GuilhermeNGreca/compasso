import type { StatusEscola } from '@/generated/prisma/client';
import * as plataformaRepository from './plataforma.repository';

export class ErroPlataforma extends Error {}

export async function listarEscolas() {
  const escolas = await plataformaRepository.listarEscolasComIndependentes();
  return escolas.map((escola) => ({
    id: escola.id,
    nome: escola.nome,
    status: escola.status,
    independentesUsados: escola._count.professores,
    limiteIndependentes: escola.limiteIndependentes,
  }));
}

/** Bloquear corta o acesso de todos da escola na hora; ativar devolve. */
export async function alterarStatus(escolaId: string, status: StatusEscola) {
  const escola = await plataformaRepository.buscarEscolaComIndependentes(escolaId);
  if (!escola) throw new ErroPlataforma('Escola não encontrada.');
  await plataformaRepository.atualizarStatus(escolaId, status);
}

/** O limite não pode ficar abaixo do número de independentes que a escola já tem. */
export function validarNovoLimite(novoLimite: number, independentesUsados: number): string | null {
  if (novoLimite < independentesUsados) {
    return `Esta escola já tem ${independentesUsados} professor(es) independente(s) ativo(s). O limite não pode ser menor que isso.`;
  }
  return null;
}

export async function alterarLimiteIndependentes(escolaId: string, novoLimite: number) {
  const escola = await plataformaRepository.buscarEscolaComIndependentes(escolaId);
  if (!escola) throw new ErroPlataforma('Escola não encontrada.');

  const erro = validarNovoLimite(novoLimite, escola._count.professores);
  if (erro) throw new ErroPlataforma(erro);

  await plataformaRepository.atualizarLimiteIndependentes(escolaId, novoLimite);
}
