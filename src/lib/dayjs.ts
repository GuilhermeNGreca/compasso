import dayjs from 'dayjs';
import 'dayjs/locale/pt-br';
import timezone from 'dayjs/plugin/timezone';
import utc from 'dayjs/plugin/utc';

// Configuração única do dayjs: português do Brasil e fuso de São Paulo
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.locale('pt-br');

export const FUSO_HORARIO = 'America/Sao_Paulo';

/** Data de hoje em São Paulo, no formato "2026-12-12". */
export function hojeIso(): string {
  return dayjs().tz(FUSO_HORARIO).format('YYYY-MM-DD');
}

/**
 * Converte uma data sem horário vinda do banco (@db.Date) para "2026-12-12".
 * O banco devolve essas datas à meia-noite em UTC, então lemos em UTC.
 */
export function dataDoBancoParaIso(data: Date): string {
  return data.toISOString().slice(0, 10);
}

/** "2026-12-12" → Date à meia-noite em UTC, para comparar com datas sem horário do banco. */
export function isoParaDataDoBanco(iso: string): Date {
  return new Date(`${iso}T00:00:00Z`);
}

export { dayjs };
