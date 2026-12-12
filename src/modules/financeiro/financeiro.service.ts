import { dataDoBancoParaIso, hojeIso } from '@/lib/dayjs';
import * as financeiroRepository from './financeiro.repository';
import { situacaoDaCobranca, type SituacaoCobranca } from './situacao';

export type MensalidadePortal = {
  id: string;
  descricao: string;
  aluno: string;
  vencimento: string;
  valorCentavos: number;
  situacao: SituacaoCobranca;
};

/** Mensalidades dos alunos ligados à pessoa (portal). */
export async function listarMensalidadesDosAlunos(
  escolaId: string,
  alunoIds: string[],
): Promise<MensalidadePortal[]> {
  if (alunoIds.length === 0) return [];
  const cobrancas = await financeiroRepository.listarCobrancasDosAlunos(escolaId, alunoIds);
  const hoje = hojeIso();

  return cobrancas.map((cobranca) => {
    const vencimento = dataDoBancoParaIso(cobranca.vencimento);
    return {
      id: cobranca.id,
      descricao: cobranca.descricao,
      aluno: cobranca.aluno.nome,
      vencimento,
      valorCentavos:
        cobranca.valorCentavos -
        cobranca.descontoCentavos +
        cobranca.multaCentavos +
        cobranca.jurosCentavos,
      situacao: situacaoDaCobranca({ status: cobranca.status, vencimento }, hoje),
    };
  });
}
