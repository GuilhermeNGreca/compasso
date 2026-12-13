// Contrato que todo provedor de pagamentos segue (fake no desenvolvimento, Asaas depois).
// O resto do sistema só conhece este contrato, nunca o provedor diretamente.

export type NovaCobrancaNoProvedor = {
  /** Id da cobrança no nosso banco (para o provedor devolver no aviso de pagamento) */
  cobrancaId: string;
  descricao: string;
  valorCentavos: number;
  vencimento: string;
  pagador: { nome: string; email: string | null; cpf: string | null };
  /** Divisão do valor: parte do professor independente (0 quando é da escola) */
  split: { percentualProfessor: number };
};

export type CobrancaNoProvedor = { idExterno: string; linkPagamento: string };

/** Aviso de pagamento já traduzido para o nosso formato. */
export type AvisoDePagamento = {
  /** Id do aviso no provedor: o mesmo aviso repetido tem o mesmo id */
  idDoAviso: string;
  idExterno: string;
  valorPagoCentavos: number;
  pagoEm: Date;
  metodo: 'PIX' | 'BOLETO' | 'CARTAO';
};

export interface ProvedorPagamentos {
  nome: string;
  criarCobranca(dados: NovaCobrancaNoProvedor): Promise<CobrancaNoProvedor>;
  /** Lê o corpo do webhook. Devolve null quando o aviso não é de pagamento confirmado. */
  lerAviso(corpo: unknown): AvisoDePagamento | null;
}

/** Problema ao falar com o provedor (sem chave, recusa, fora do ar). A mensagem pode ir para a tela. */
export class ErroDoProvedor extends Error {}
