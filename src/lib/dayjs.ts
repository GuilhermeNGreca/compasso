import dayjs from 'dayjs';
import 'dayjs/locale/pt-br';
import timezone from 'dayjs/plugin/timezone';
import utc from 'dayjs/plugin/utc';

// Configuração única do dayjs: português do Brasil e fuso de São Paulo
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.locale('pt-br');

export const FUSO_HORARIO = 'America/Sao_Paulo';

export { dayjs };
