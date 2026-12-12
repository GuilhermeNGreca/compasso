import * as plataformaRepository from './plataforma.repository';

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
