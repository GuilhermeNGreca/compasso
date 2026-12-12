import { dayjs, FUSO_HORARIO } from './dayjs';

const formatadorMoeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** 12345 centavos → "R$ 123,45" */
export function formatarMoeda(centavos: number): string {
  return formatadorMoeda.format(centavos / 100);
}

/**
 * Formata uma data como DD/MM/AAAA.
 * - "2026-03-05" (data sem horário, ex.: vencimento) é mostrada como está.
 * - Data com horário é convertida para o fuso de São Paulo antes.
 */
export function formatarData(valor: string | Date): string {
  if (typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    const [ano, mes, dia] = valor.split('-');
    return `${dia}/${mes}/${ano}`;
  }
  return dayjs(valor).tz(FUSO_HORARIO).format('DD/MM/YYYY');
}

function somenteDigitos(texto: string): string {
  return texto.replace(/\D/g, '');
}

/** "11987654321" → "(11) 98765-4321"; "1134567890" → "(11) 3456-7890" */
export function formatarTelefone(telefone: string): string {
  const d = somenteDigitos(telefone);
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return telefone;
}

/** "12345678901" → "123.456.789-01" */
export function formatarCpf(cpf: string): string {
  const d = somenteDigitos(cpf);
  if (d.length !== 11) return cpf;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

/**
 * Lê um valor em reais digitado pela pessoa e devolve em centavos.
 * Aceita "160", "160,5", "160,50", "1.234,56" e "R$ 160,00". Devolve null se não for um valor.
 */
export function lerReaisEmCentavos(texto: string): number | null {
  const limpo = texto.replace(/R\$/i, '').replace(/\s/g, '');
  if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$/.test(limpo)) return null;
  const [inteiros = '0', decimais = ''] = limpo.replace(/\./g, '').split(',');
  return Number(inteiros) * 100 + Number(decimais.padEnd(2, '0'));
}

/** 16000 centavos → "160,00" (para preencher campos de valor) */
export function centavosParaTexto(centavos: number): string {
  return (centavos / 100).toFixed(2).replace('.', ',');
}
