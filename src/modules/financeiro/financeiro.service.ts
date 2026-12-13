import { Prisma, type MetodoPagamento } from '@/generated/prisma/client';
import { dataDoBancoParaIso, dayjs, FUSO_HORARIO, hojeIso, isoParaDataDoBanco } from '@/lib/dayjs';
import { ErroDoProvedor, obterProvedor } from '@/lib/pagamentos';
import { emTransacao, type Db } from '@/lib/transacao';
import * as escolasService from '@/modules/escolas/escolas.service';
import { buscarProfessor } from '@/modules/professores/professores.service';
import {
  calcularEncargos,
  cobraNoMes,
  dividirValor,
  nomeDoMes,
  somarMeses,
  vencimentoNoMes,
} from './calculos';
import * as financeiroRepository from './financeiro.repository';
import { situacaoDaCobranca, type SituacaoCobranca } from './situacao';

export class ErroFinanceiro extends Error {}

/** Mês de hoje no fuso da escola: "2026-12" */
export function mesAtual() {
  return hojeIso().slice(0, 7);
}

// ---------- Portal ----------

export type MensalidadePortal = {
  id: string;
  descricao: string;
  aluno: string;
  vencimento: string;
  valorCentavos: number;
  /** Em aberto: quanto custa pagar hoje (com multa e juros, se houver). Paga: null */
  devidoCentavos: number | null;
  situacao: SituacaoCobranca;
  pagamento: { pagoEm: string; metodo: string | null; valorPagoCentavos: number } | null;
};

const NOMES_METODO = {
  PIX: 'Pix',
  BOLETO: 'Boleto',
  CARTAO: 'Cartão',
  DINHEIRO: 'Dinheiro',
} as const;

/** Mensalidades dos alunos ligados à pessoa (portal), da mais nova para a mais antiga. */
export async function listarMensalidadesDosAlunos(
  escolaId: string,
  alunoIds: string[],
): Promise<MensalidadePortal[]> {
  if (alunoIds.length === 0) return [];
  const cobrancas = await financeiroRepository.listarCobrancasDosAlunos(escolaId, alunoIds);
  const hoje = hojeIso();
  return Promise.all(
    cobrancas.map(async (c) => {
      const vencimento = dataDoBancoParaIso(c.vencimento);
      const paga = c.status === 'PAGA';
      return {
        id: c.id,
        descricao: c.descricao,
        aluno: c.aluno.nome,
        vencimento,
        valorCentavos: c.valorCentavos - c.descontoCentavos,
        devidoCentavos: paga ? null : (await calcularDevido(c, hoje)).total,
        situacao: situacaoDaCobranca({ status: c.status, vencimento }, hoje),
        pagamento:
          paga && c.pagoEm
            ? {
                pagoEm: c.pagoEm.toISOString(),
                metodo: c.metodo ? NOMES_METODO[c.metodo] : null,
                valorPagoCentavos: c.valorPagoCentavos ?? 0,
              }
            : null,
      };
    }),
  );
}

/**
 * Link de pagamento pedido pelo portal. Só para mensalidades dos alunos ligados
 * à pessoa logada (ela mesma ou os filhos): `alunoIds` vem da sessão, nunca do formulário.
 */
export async function obterLinkDePagamentoDoPortal(
  escolaId: string,
  alunoIds: string[],
  cobrancaId: string,
) {
  const cobranca = await financeiroRepository.buscarCobranca(escolaId, cobrancaId);
  if (!cobranca || !alunoIds.includes(cobranca.alunoId)) {
    throw new ErroFinanceiro('Mensalidade não encontrada.');
  }
  return obterLinkDePagamento(escolaId, cobrancaId);
}

/** Quanto o aluno deve em cobranças vencidas e não pagas (aviso ao reativar matrícula). */
export async function resumoDeDebitos(escolaId: string, alunoId: string) {
  const vencidas = await financeiroRepository.listarCobrancasVencidasDoAluno(
    escolaId,
    alunoId,
    isoParaDataDoBanco(hojeIso()),
  );
  return {
    quantidade: vencidas.length,
    totalCentavos: vencidas.reduce((total, c) => total + c.valorCentavos - c.descontoCentavos, 0),
  };
}

// ---------- Geração das mensalidades ----------

/**
 * Gera as mensalidades do mês para as matrículas ativas (ou só para uma).
 * Pode rodar quantas vezes quiser: a mesma matrícula nunca ganha duas cobranças no mesmo mês.
 * Trancadas e canceladas não geram. O primeiro mês é cobrado cheio.
 */
export async function gerarMensalidades(escolaId: string, mes: string, matriculaId?: string) {
  const matriculas = await financeiroRepository.listarMatriculasParaCobrar(escolaId, matriculaId);
  const fimDoMes = `${mes}-31`;

  const novas = matriculas
    .filter((m) => dataDoBancoParaIso(m.dataInicio) <= fimDoMes)
    .filter((m) => cobraNoMes(m.plano.periodicidade, dataDoBancoParaIso(m.dataInicio), mes))
    .map((m) => ({
      escolaId,
      alunoId: m.alunoId,
      matriculaId: m.id,
      competencia: mes,
      // Herda o dono do dinheiro da turma e guarda o percentual de hoje (para o split)
      professorDonoId: m.turma.professorDonoId,
      percentualProfessor: m.turma.professorDono?.percentualProfessor ?? 0,
      descricao: `Mensalidade de ${nomeDoMes(mes)}, ${m.turma.nome}`,
      valorCentavos: m.valorCentavos,
      descontoCentavos: m.descontoCentavos,
      vencimento: isoParaDataDoBanco(
        vencimentoNoMes(mes, m.diaVencimento, dataDoBancoParaIso(m.dataInicio)),
      ),
    }));

  if (novas.length === 0) return 0;
  return financeiroRepository.criarMensalidades(novas);
}

/** Pendentes que passaram do vencimento viram "atrasadas". */
export function atualizarAtrasadas(escolaId: string) {
  return financeiroRepository.marcarAtrasadas(escolaId, isoParaDataDoBanco(hojeIso()));
}

/** Tarefa diária (cron): em todas as escolas ativas, gera as mensalidades do mês e marca atrasos. */
export async function rotinaDiariaDeCobrancas() {
  const mes = mesAtual();
  let geradas = 0;
  let atrasadas = 0;
  for (const escolaId of await escolasService.listarIdsDasEscolasAtivas()) {
    geradas += await gerarMensalidades(escolaId, mes);
    atrasadas += await atualizarAtrasadas(escolaId);
  }
  return { mes, geradas, atrasadas };
}

// ---------- Valor devido (com multa e juros) ----------

type CobrancaParaCalculo = {
  escolaId: string;
  professorDonoId: string | null;
  valorCentavos: number;
  descontoCentavos: number;
  vencimento: Date;
};

/** Quanto a cobrança vale numa data, com multa e juros do dono do dinheiro (se ligados). */
async function calcularDevido(cobranca: CobrancaParaCalculo, data: string) {
  const regras = await escolasService.buscarRegrasDoDono(
    cobranca.escolaId,
    cobranca.professorDonoId,
  );
  const base = cobranca.valorCentavos - cobranca.descontoCentavos;
  const encargos = calcularEncargos(base, dataDoBancoParaIso(cobranca.vencimento), data, {
    multaAtiva: regras?.multaAtiva ?? false,
    multaPercentual: regras?.multaPercentual ?? 0,
    jurosAtivo: regras?.jurosAtivo ?? false,
    jurosPercentualMes: regras?.jurosPercentualMes ?? 0,
  });
  return { base, ...encargos, total: base + encargos.multaCentavos + encargos.jurosCentavos };
}

type CobrancaComDados = NonNullable<
  Awaited<ReturnType<typeof financeiroRepository.buscarCobranca>>
>;

async function paraLinha(c: CobrancaComDados, hoje: string) {
  const vencimento = dataDoBancoParaIso(c.vencimento);
  const devido = c.status === 'PAGA' ? null : await calcularDevido(c, hoje);
  return {
    id: c.id,
    aluno: c.aluno.nome,
    descricao: c.descricao,
    vencimento,
    situacao: situacaoDaCobranca({ status: c.status, vencimento }, hoje),
    valorCentavos: c.valorCentavos - c.descontoCentavos,
    devidoCentavos: devido?.total ?? null,
    diasDeAtraso: devido?.diasDeAtraso ?? 0,
    valorPagoCentavos: c.valorPagoCentavos,
    pagoEm: c.pagoEm ? c.pagoEm.toISOString() : null,
    metodo: c.metodo,
    donoDoDinheiro: c.professorDono?.nome ?? null,
    linkPagamento: c.linkPagamento,
  };
}

export type LinhaCobranca = Awaited<ReturnType<typeof paraLinha>>;

/** Uma cobrança com o detalhe do valor de hoje (original, desconto, multa e juros). */
export async function buscarCobrancaDetalhada(escolaId: string, cobrancaId: string) {
  const cobranca = await financeiroRepository.buscarCobranca(escolaId, cobrancaId);
  if (!cobranca) return null;
  const hoje = hojeIso();
  const linha = await paraLinha(cobranca, hoje);
  const devido = cobranca.status === 'PAGA' ? null : await calcularDevido(cobranca, hoje);
  return {
    ...linha,
    alunoId: cobranca.alunoId,
    valorOriginalCentavos: cobranca.valorCentavos,
    descontoCentavos: cobranca.descontoCentavos,
    multaCentavos: devido?.multaCentavos ?? cobranca.multaCentavos,
    jurosCentavos: devido?.jurosCentavos ?? cobranca.jurosCentavos,
    percentualProfessor: cobranca.professorDonoId ? cobranca.percentualProfessor : null,
  };
}

export async function listarMensalidadesDoMes(
  escolaId: string,
  mes: string,
  professorDonoId?: string,
) {
  const cobrancas = await financeiroRepository.listarCobrancasDoMes(escolaId, mes, professorDonoId);
  const hoje = hojeIso();
  return Promise.all(cobrancas.map((c) => paraLinha(c, hoje)));
}

export async function listarInadimplencia(escolaId: string, professorDonoId?: string) {
  const hoje = hojeIso();
  const cobrancas = await financeiroRepository.listarCobrancasEmAtraso(
    escolaId,
    isoParaDataDoBanco(hoje),
    professorDonoId,
  );
  return Promise.all(cobrancas.map((c) => paraLinha(c, hoje)));
}

// ---------- Pagamentos ----------

/** Baixa feita pela escola (pagamento em dinheiro, Pix direto etc.), pelo valor devido hoje. */
export async function darBaixaManual(
  escolaId: string,
  cobrancaId: string,
  metodo: MetodoPagamento,
) {
  const cobranca = await financeiroRepository.buscarCobranca(escolaId, cobrancaId);
  if (!cobranca) throw new ErroFinanceiro('Cobrança não encontrada.');
  if (cobranca.status === 'PAGA') throw new ErroFinanceiro('Esta cobrança já está paga.');

  const devido = await calcularDevido(cobranca, hojeIso());
  const alteradas = await financeiroRepository.darBaixa(
    { escolaId, id: cobrancaId },
    {
      valorPagoCentavos: devido.total,
      multaCentavos: devido.multaCentavos,
      jurosCentavos: devido.jurosCentavos,
      pagoEm: new Date(),
      metodo,
    },
  );
  if (alteradas === 0) throw new ErroFinanceiro('Esta cobrança já está paga.');
  return devido.total;
}

/**
 * Repasse da parte do independente pelo provedor (split). Usa o percentual guardado na cobrança,
 * com a mesma conta dos relatórios. Sem carteira cadastrada, a divisão fica só nos relatórios.
 */
async function repasseDoIndependente(
  escolaId: string,
  cobranca: { professorDonoId: string | null; percentualProfessor: number },
  totalCentavos: number,
) {
  if (!cobranca.professorDonoId || cobranca.percentualProfessor === 0) return null;
  const professor = await buscarProfessor(escolaId, cobranca.professorDonoId);
  if (!professor?.carteiraAsaas) return null;
  return {
    carteira: professor.carteiraAsaas,
    valorProfessorCentavos: dividirValor(totalCentavos, cobranca.percentualProfessor)
      .professorCentavos,
  };
}

/**
 * Link para pagar a cobrança. Na primeira vez, registra a cobrança no provedor
 * (com o valor devido hoje e a divisão do independente) e guarda o link.
 */
export async function obterLinkDePagamento(escolaId: string, cobrancaId: string) {
  const cobranca = await financeiroRepository.buscarCobranca(escolaId, cobrancaId);
  if (!cobranca) throw new ErroFinanceiro('Cobrança não encontrada.');
  if (cobranca.status === 'PAGA') throw new ErroFinanceiro('Esta cobrança já está paga.');
  if (cobranca.status === 'CANCELADA') throw new ErroFinanceiro('Esta cobrança foi cancelada.');
  if (cobranca.linkPagamento) return cobranca.linkPagamento;

  const devido = await calcularDevido(cobranca, hojeIso());
  // Quem paga: o responsável, quando houver; senão, o próprio aluno
  const pagador = cobranca.aluno.responsavel ?? {
    nome: cobranca.aluno.nome,
    email: cobranca.aluno.email,
    cpf: cobranca.aluno.cpf,
  };
  let noProvedor;
  try {
    noProvedor = await obterProvedor().criarCobranca({
      cobrancaId: cobranca.id,
      descricao: cobranca.descricao,
      valorCentavos: devido.total,
      vencimento: dataDoBancoParaIso(cobranca.vencimento),
      pagador,
      split: await repasseDoIndependente(escolaId, cobranca, devido.total),
    });
  } catch (e) {
    if (e instanceof ErroDoProvedor) throw new ErroFinanceiro(e.message);
    throw e;
  }
  await financeiroRepository.guardarCobrancaNoProvedor(escolaId, cobrancaId, noProvedor);
  return noProvedor.linkPagamento;
}

export type ResultadoDoAviso = 'processado' | 'repetido' | 'ignorado';

/**
 * Trata o aviso de pagamento que chega pelo webhook. É idempotente:
 * - o mesmo aviso repetido é anotado uma vez só (o id do aviso é único no banco);
 * - a baixa só acontece se a cobrança ainda não estava paga.
 */
export async function processarAvisoDePagamento(corpo: unknown): Promise<ResultadoDoAviso> {
  const provedor = obterProvedor();
  const aviso = provedor.lerAviso(corpo);
  if (!aviso) return 'ignorado';

  const cobranca = await financeiroRepository.buscarCobrancaPeloIdExterno(aviso.idExterno);
  if (!cobranca) return 'ignorado';

  const pagoEm = dayjs(aviso.pagoEm).tz(FUSO_HORARIO).format('YYYY-MM-DD');
  const devido = await calcularDevido(cobranca, pagoEm);

  try {
    await emTransacao(async (tx) => {
      await financeiroRepository.registrarAviso(
        {
          provedor: provedor.nome,
          idDoAviso: aviso.idDoAviso,
          corpo: corpo as Prisma.InputJsonValue,
        },
        tx,
      );
      await financeiroRepository.darBaixa(
        { idExterno: aviso.idExterno },
        {
          valorPagoCentavos: aviso.valorPagoCentavos,
          multaCentavos: devido.multaCentavos,
          jurosCentavos: devido.jurosCentavos,
          pagoEm: aviso.pagoEm,
          metodo: aviso.metodo,
        },
        tx,
      );
    });
  } catch (e) {
    // P2002 = valor repetido em campo único: este aviso já tinha sido processado
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') return 'repetido';
    throw e;
  }
  return 'processado';
}

/** Dados da cobrança para a página de pagamento de teste (provedor fake). */
export async function buscarCobrancaParaPagamentoDeTeste(idExterno: string) {
  const cobranca = await financeiroRepository.buscarCobrancaPeloIdExterno(idExterno);
  if (!cobranca) return null;
  const devido = await calcularDevido(cobranca, hojeIso());
  return {
    descricao: cobranca.descricao,
    valorCentavos: devido.total,
    paga: cobranca.status === 'PAGA',
  };
}

// ---------- Relatório do mês ----------

function limitesDoMes(mes: string) {
  const inicio = dayjs.tz(`${mes}-01`, FUSO_HORARIO);
  return {
    inicio: inicio.toDate(),
    fim: inicio.add(1, 'month').toDate(),
    inicioData: isoParaDataDoBanco(`${mes}-01`),
    fimData: isoParaDataDoBanco(`${somarMeses(mes, 1)}-01`),
  };
}

/**
 * Receita do mês separada: escola × cada independente × total movimentado.
 * O que entra numa turma de independente é dividido pelo percentual guardado na cobrança.
 */
export async function relatorioDoMes(escolaId: string, mes: string) {
  const limites = limitesDoMes(mes);
  const [pagamentos, despesas] = await Promise.all([
    financeiroRepository.listarPagamentosEntre(escolaId, limites.inicio, limites.fim),
    financeiroRepository.listarDespesasEntre(escolaId, limites.inicioData, limites.fimData),
  ]);

  let totalMovimentado = 0;
  let escolaCentavos = 0;
  const independentes = new Map<
    string,
    { nome: string; movimentado: number; professor: number; escola: number; despesas: number }
  >();
  const doIndependente = (id: string, nome: string) => {
    const atual = independentes.get(id) ?? {
      nome,
      movimentado: 0,
      professor: 0,
      escola: 0,
      despesas: 0,
    };
    independentes.set(id, atual);
    return atual;
  };

  for (const p of pagamentos) {
    const valor = p.valorPagoCentavos ?? 0;
    totalMovimentado += valor;
    if (!p.professorDonoId) {
      escolaCentavos += valor;
      continue;
    }
    const partes = dividirValor(valor, p.percentualProfessor);
    escolaCentavos += partes.escolaCentavos;
    const linha = doIndependente(p.professorDonoId, p.professorDono?.nome ?? 'Professor');
    linha.movimentado += valor;
    linha.professor += partes.professorCentavos;
    linha.escola += partes.escolaCentavos;
  }

  let despesasEscola = 0;
  for (const d of despesas) {
    if (d.professorDonoId) {
      doIndependente(d.professorDonoId, d.professorDono?.nome ?? 'Professor').despesas +=
        d.valorCentavos;
    } else {
      despesasEscola += d.valorCentavos;
    }
  }

  return {
    mes,
    nomeDoMes: nomeDoMes(mes),
    totalMovimentado,
    escolaCentavos,
    despesasEscola,
    saldoEscola: escolaCentavos - despesasEscola,
    independentes: [...independentes.entries()]
      .map(([id, valores]) => ({ id, ...valores }))
      .sort((a, b) => a.nome.localeCompare(b.nome)),
  };
}

// ---------- Despesas ----------

export async function listarDespesasDoMes(escolaId: string, mes: string, professorDonoId?: string) {
  const limites = limitesDoMes(mes);
  const despesas = await financeiroRepository.listarDespesasEntre(
    escolaId,
    limites.inicioData,
    limites.fimData,
    professorDonoId,
  );
  return despesas.map((d) => ({
    id: d.id,
    descricao: d.descricao,
    categoria: d.categoria,
    valorCentavos: d.valorCentavos,
    data: dataDoBancoParaIso(d.data),
    donoDoDinheiro: d.professorDono?.nome ?? null,
  }));
}

/** Despesa da escola (as dos independentes são lançadas por eles, na área do professor). */
export async function lancarDespesaDaEscola(
  escolaId: string,
  dados: { descricao: string; categoria: string; valorCentavos: number; data: string },
) {
  await financeiroRepository.criarDespesa({
    escolaId,
    professorDonoId: null,
    descricao: dados.descricao,
    categoria: dados.categoria,
    valorCentavos: dados.valorCentavos,
    data: isoParaDataDoBanco(dados.data),
  });
}

/** Despesa do professor independente (só ele lança as dele). */
export async function lancarDespesaDoIndependente(
  escolaId: string,
  professorId: string,
  dados: { descricao: string; categoria: string; valorCentavos: number; data: string },
) {
  await financeiroRepository.criarDespesa({
    escolaId,
    professorDonoId: professorId,
    descricao: dados.descricao,
    categoria: dados.categoria,
    valorCentavos: dados.valorCentavos,
    data: isoParaDataDoBanco(dados.data),
  });
}

/** O mês do independente: a parte dele do que entrou, o que ficou com a escola e as despesas dele. */
export async function relatorioDoIndependente(escolaId: string, professorId: string, mes: string) {
  const relatorio = await relatorioDoMes(escolaId, mes);
  const meu = relatorio.independentes.find((i) => i.id === professorId);
  const parteProfessor = meu?.professor ?? 0;
  const despesas = meu?.despesas ?? 0;
  return {
    nomeDoMes: relatorio.nomeDoMes,
    movimentado: meu?.movimentado ?? 0,
    parteProfessor,
    parteEscola: meu?.escola ?? 0,
    despesas,
    saldo: parteProfessor - despesas,
  };
}

// ─── Eventos ───

/**
 * Cobrança da participação num evento pago. Herda o dono do dinheiro do evento;
 * se for de um independente, guarda o percentual dele (para o split).
 */
export async function cobrarParticipacaoNoEvento(
  escolaId: string,
  dados: {
    eventoId: string;
    alunoId: string;
    professorDonoId: string | null;
    nomeDoEvento: string;
    valorCentavos: number;
    vencimento: string;
  },
  db?: Db,
) {
  const professor = dados.professorDonoId
    ? await buscarProfessor(escolaId, dados.professorDonoId)
    : null;
  await financeiroRepository.criarCobrancaDeEvento(
    {
      escolaId,
      alunoId: dados.alunoId,
      eventoId: dados.eventoId,
      professorDonoId: dados.professorDonoId,
      percentualProfessor: professor?.percentualProfessor ?? 0,
      descricao: dados.nomeDoEvento,
      valorCentavos: dados.valorCentavos,
      vencimento: isoParaDataDoBanco(dados.vencimento),
    },
    db,
  );
}

export function cancelarCobrancasDoEvento(
  escolaId: string,
  eventoId: string,
  alunoId: string | null,
  db?: Db,
) {
  return financeiroRepository.cancelarCobrancasAbertasDoEvento(escolaId, eventoId, alunoId, db);
}

/** Alguém (ou o aluno indicado) já pagou este evento? */
export async function eventoTemPagamento(
  escolaId: string,
  eventoId: string,
  alunoId: string | null,
) {
  return (await financeiroRepository.contarPagasDoEvento(escolaId, eventoId, alunoId)) > 0;
}

/** Dinheiro do evento: arrecadado, a receber, despesas, saldo e a situação de cada aluno. */
export async function resumoDoEvento(escolaId: string, eventoId: string) {
  const hoje = hojeIso();
  const [cobrancas, despesas] = await Promise.all([
    financeiroRepository.listarCobrancasDoEvento(escolaId, eventoId),
    financeiroRepository.listarDespesasDoEvento(escolaId, eventoId),
  ]);
  let arrecadado = 0;
  let aReceber = 0;
  let parteProfessor = 0;
  // Situação e id da cobrança de cada participante (o id leva à tela de receber)
  const porAluno = new Map<string, { situacao: SituacaoCobranca; cobrancaId: string }>();
  for (const c of cobrancas) {
    const vencimento = dataDoBancoParaIso(c.vencimento);
    porAluno.set(c.alunoId, {
      situacao: situacaoDaCobranca({ status: c.status, vencimento }, hoje),
      cobrancaId: c.id,
    });
    if (c.status === 'PAGA') {
      const pago = c.valorPagoCentavos ?? 0;
      arrecadado += pago;
      parteProfessor += dividirValor(pago, c.percentualProfessor).professorCentavos;
    } else {
      aReceber += c.valorCentavos - c.descontoCentavos;
    }
  }
  const totalDespesas = despesas.reduce((t, d) => t + d.valorCentavos, 0);
  return {
    arrecadado,
    aReceber,
    parteProfessor,
    parteEscola: arrecadado - parteProfessor,
    despesas: despesas.map((d) => ({
      id: d.id,
      descricao: d.descricao,
      categoria: d.categoria,
      valorCentavos: d.valorCentavos,
      data: dataDoBancoParaIso(d.data),
    })),
    totalDespesas,
    saldo: arrecadado - totalDespesas,
    porAluno,
  };
}

/** Despesa ligada a um evento (o dono do dinheiro é o dono do evento). */
export async function lancarDespesaDoEvento(
  escolaId: string,
  evento: { id: string; professorDonoId: string | null },
  dados: { descricao: string; categoria: string; valorCentavos: number; data: string },
) {
  await financeiroRepository.criarDespesa({
    escolaId,
    professorDonoId: evento.professorDonoId,
    eventoId: evento.id,
    descricao: dados.descricao,
    categoria: dados.categoria,
    valorCentavos: dados.valorCentavos,
    data: isoParaDataDoBanco(dados.data),
  });
}
