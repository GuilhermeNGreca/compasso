import { dayjs, FUSO_HORARIO, hojeIso, isoParaDataDoBanco } from '@/lib/dayjs';
import { datasSemAulaEntre } from '@/modules/calendario/calendario.service';
import { listarInadimplencia, relatorioDoMes } from '@/modules/financeiro/financeiro.service';
import { contarPorStatus } from '@/modules/leads/leads.service';
import { turmasComChamadaNoDia } from '@/modules/presencas/presencas.service';
import { listarReposicoes } from '@/modules/reposicoes/reposicoes.service';
import { diaDaSemana, somarDias } from '@/modules/turmas/horarios';
import { listarTurmasDaEscola } from '@/modules/turmas/turmas.service';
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

/**
 * O dia da escola: aulas de hoje (com a chamada feita ou não) e o que precisa de atenção.
 * `hoje` só é passado nos testes.
 */
export async function obterDiaDaEscola(escolaId: string, hoje = hojeIso()) {
  const mes = hoje.slice(0, 7);
  const [turmas, comChamada, atrasadas, creditos, relatorio, semAula, leads] = await Promise.all([
    listarTurmasDaEscola(escolaId),
    turmasComChamadaNoDia(escolaId, hoje),
    listarInadimplencia(escolaId),
    listarReposicoes(escolaId, ['DISPONIVEL']),
    relatorioDoMes(escolaId, mes),
    datasSemAulaEntre(escolaId, hoje, hoje),
    contarPorStatus(escolaId),
  ]);
  const ativas = turmas.filter((t) => t.ativa);
  const dia = diaDaSemana(hoje);

  const aulasDeHoje = semAula.has(hoje)
    ? []
    : ativas
        .flatMap((t) =>
          t.horarios
            .filter((h) => h.diaSemana === dia)
            .map((h) => ({
              turmaId: t.id,
              turma: t.nome,
              professor: t.professor,
              horaInicio: h.horaInicio,
              horaFim: h.horaFim,
              chamadaFeita: comChamada.has(t.id),
            })),
        )
        .sort((a, b) => a.horaInicio.localeCompare(b.horaInicio));

  const emUmaSemana = somarDias(hoje, 7);
  return {
    semAulaHoje: semAula.has(hoje),
    aulasDeHoje,
    receita: {
      escolaCentavos: relatorio.escolaCentavos,
      independentesCentavos: relatorio.independentes.reduce((t, i) => t + i.professor, 0),
    },
    atencao: {
      cobrancasEmAtraso: atrasadas.length,
      alunosEmAtraso: new Set(atrasadas.map((c) => c.aluno)).size,
      reposicoesParaAgendar: creditos.length,
      reposicoesVencendo: creditos.filter((c) => c.expiraEm <= emUmaSemana).length,
      leadsSemContato: leads.NOVO,
      turmasLotadas: ativas.filter((t) => t.ocupadas >= t.capacidade).map((t) => t.nome),
    },
  };
}
