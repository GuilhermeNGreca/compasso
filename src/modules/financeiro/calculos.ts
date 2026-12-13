// Contas do financeiro (sem acesso ao banco: fáceis de testar).
// Datas no formato "2026-12-10" e meses no formato "2026-12".

import type { Periodicidade } from '@/generated/prisma/client';

const MESES_DA_PERIODICIDADE: Record<Periodicidade, number> = {
  MENSAL: 1,
  TRIMESTRAL: 3,
  SEMESTRAL: 6,
  ANUAL: 12,
};

const NOMES_MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

function partesDoMes(mes: string) {
  const [ano = 0, numero = 1] = mes.split('-').map(Number);
  return { ano, numero };
}

/** "2026-12" → "dezembro de 2026" */
export function nomeDoMes(mes: string): string {
  const { ano, numero } = partesDoMes(mes);
  return `${NOMES_MESES[numero - 1] ?? mes} de ${ano}`;
}

/** Soma (ou subtrai) meses: ("2026-12", 1) → "2027-01" */
export function somarMeses(mes: string, quantidade: number): string {
  const { ano, numero } = partesDoMes(mes);
  const total = ano * 12 + (numero - 1) + quantidade;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`;
}

function mesesEntre(de: string, ate: string) {
  const a = partesDoMes(de);
  const b = partesDoMes(ate);
  return (b.ano - a.ano) * 12 + (b.numero - a.numero);
}

/**
 * Este mês tem cobrança? A primeira é no mês de início da matrícula (cheia, sem
 * valor proporcional). Depois, a cada 1, 3, 6 ou 12 meses, conforme o plano.
 */
export function cobraNoMes(periodicidade: Periodicidade, dataInicio: string, mes: string) {
  const distancia = mesesEntre(dataInicio.slice(0, 7), mes);
  return distancia >= 0 && distancia % MESES_DA_PERIODICIDADE[periodicidade] === 0;
}

/**
 * Vencimento no mês. No primeiro mês, se o dia de vencimento já passou quando a
 * matrícula começou, vence no próprio dia do início.
 */
export function vencimentoNoMes(mes: string, diaVencimento: number, dataInicio: string) {
  const vencimento = `${mes}-${String(diaVencimento).padStart(2, '0')}`;
  return vencimento < dataInicio ? dataInicio : vencimento;
}

function diasEntre(de: string, ate: string) {
  return Math.round((Date.parse(`${ate}T00:00:00Z`) - Date.parse(`${de}T00:00:00Z`)) / 86_400_000);
}

export type RegrasDeCobranca = {
  multaAtiva: boolean;
  multaPercentual: number;
  jurosAtivo: boolean;
  jurosPercentualMes: number;
};

/**
 * Multa e juros de uma cobrança paga depois do vencimento (só se a escola ou o
 * independente ligou essas opções). Multa: uma vez só. Juros: por dia de atraso,
 * proporcional ao percentual do mês (mês de 30 dias).
 */
export function calcularEncargos(
  baseCentavos: number,
  vencimento: string,
  hoje: string,
  regras: RegrasDeCobranca,
) {
  const diasDeAtraso = Math.max(0, diasEntre(vencimento, hoje));
  if (diasDeAtraso === 0) return { multaCentavos: 0, jurosCentavos: 0, diasDeAtraso };

  const multaCentavos = regras.multaAtiva
    ? Math.round((baseCentavos * regras.multaPercentual) / 100)
    : 0;
  const jurosCentavos = regras.jurosAtivo
    ? Math.round((baseCentavos * regras.jurosPercentualMes * diasDeAtraso) / (100 * 30))
    : 0;
  return { multaCentavos, jurosCentavos, diasDeAtraso };
}

/**
 * Divide um valor recebido entre o professor independente e a escola.
 * O professor recebe o percentual dele (arredondado para baixo); o resto é da escola,
 * assim a soma das partes é sempre igual ao total.
 */
export function dividirValor(totalCentavos: number, percentualProfessor: number) {
  const professorCentavos = Math.floor((totalCentavos * percentualProfessor) / 100);
  return { professorCentavos, escolaCentavos: totalCentavos - professorCentavos };
}
