import { dayjs, FUSO_HORARIO, isoParaDataDoBanco } from '@/lib/dayjs';
import * as dashboardRepository from './dashboard.repository';

/**
 * Números do início do painel: alunos ativos, recebido no mês, em atraso e novos leads.
 * `agora` só é passado nos testes, para os números não mudarem conforme o dia.
 */
export async function obterIndicadores(escolaId: string, agora = dayjs().tz(FUSO_HORARIO)) {
  const inicioDoMes = agora.startOf('month');

  const [alunosAtivos, recebidoNoMesCentavos, emAtrasoCentavos, novosLeads] = await Promise.all([
    dashboardRepository.contarAlunosAtivos(escolaId),
    dashboardRepository.somarRecebidoEntre(
      escolaId,
      inicioDoMes.toDate(),
      inicioDoMes.add(1, 'month').toDate(),
    ),
    dashboardRepository.somarEmAtraso(escolaId, isoParaDataDoBanco(agora.format('YYYY-MM-DD'))),
    dashboardRepository.contarLeadsDesde(escolaId, agora.subtract(30, 'day').toDate()),
  ]);

  return { alunosAtivos, recebidoNoMesCentavos, emAtrasoCentavos, novosLeads };
}
