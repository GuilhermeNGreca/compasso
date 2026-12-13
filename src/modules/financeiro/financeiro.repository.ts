import type { MetodoPagamento, Prisma } from '@/generated/prisma/client';
import { prisma } from '@/lib/prisma';
import type { Db } from '@/lib/transacao';

// Repository: só lê e grava no banco. Toda consulta de escola filtra por escolaId.

export function listarCobrancas(escolaId: string) {
  return prisma.cobranca.findMany({
    where: { escolaId },
    orderBy: { vencimento: 'desc' },
  });
}

export function listarCobrancasDosAlunos(escolaId: string, alunoIds: string[]) {
  return prisma.cobranca.findMany({
    where: { escolaId, alunoId: { in: alunoIds }, status: { not: 'CANCELADA' } },
    orderBy: [{ vencimento: 'desc' }, { criadoEm: 'asc' }],
    include: { aluno: { select: { nome: true } } },
  });
}

/** Cobranças vencidas e não pagas de um aluno (antes da data informada). */
export function listarCobrancasVencidasDoAluno(escolaId: string, alunoId: string, antesDe: Date) {
  return prisma.cobranca.findMany({
    where: {
      escolaId,
      alunoId,
      status: { in: ['PENDENTE', 'ATRASADA'] },
      vencimento: { lt: antesDe },
    },
    select: { valorCentavos: true, descontoCentavos: true },
  });
}

// ---------- Geração das mensalidades ----------

/**
 * Matrículas ativas com o que é preciso para cobrar: plano (periodicidade), turma
 * (dono do dinheiro) e o percentual do independente. Leitura usada só pela geração.
 */
export function listarMatriculasParaCobrar(escolaId: string, matriculaId?: string) {
  return prisma.matricula.findMany({
    where: { escolaId, status: 'ATIVA', ...(matriculaId ? { id: matriculaId } : {}) },
    include: {
      plano: { select: { periodicidade: true } },
      turma: {
        select: {
          nome: true,
          professorDonoId: true,
          professorDono: { select: { percentualProfessor: true } },
        },
      },
    },
  });
}

/** Cria as mensalidades; as que já existem (mesma matrícula e mês) são ignoradas. */
export async function criarMensalidades(dados: Prisma.CobrancaCreateManyInput[]) {
  const resultado = await prisma.cobranca.createMany({ data: dados, skipDuplicates: true });
  return resultado.count;
}

/** Pendentes que passaram do vencimento viram "atrasadas". */
export async function marcarAtrasadas(escolaId: string, hoje: Date) {
  const resultado = await prisma.cobranca.updateMany({
    where: { escolaId, status: 'PENDENTE', vencimento: { lt: hoje } },
    data: { status: 'ATRASADA' },
  });
  return resultado.count;
}

// ---------- Cobranças ----------

const DADOS_DA_COBRANCA = {
  aluno: {
    select: {
      nome: true,
      email: true,
      cpf: true,
      responsavel: { select: { nome: true, email: true, cpf: true } },
    },
  },
  professorDono: { select: { nome: true } },
} as const;

export function buscarCobranca(escolaId: string, cobrancaId: string) {
  return prisma.cobranca.findFirst({
    where: { id: cobrancaId, escolaId },
    include: DADOS_DA_COBRANCA,
  });
}

/** `professorDonoId` preenchido: só as cobranças das turmas daquele independente. */
export function listarCobrancasDoMes(escolaId: string, mes: string, professorDonoId?: string) {
  return prisma.cobranca.findMany({
    where: {
      escolaId,
      competencia: mes,
      status: { not: 'CANCELADA' },
      ...(professorDonoId ? { professorDonoId } : {}),
    },
    orderBy: [{ vencimento: 'asc' }, { aluno: { nome: 'asc' } }],
    include: DADOS_DA_COBRANCA,
  });
}

export function listarCobrancasEmAtraso(escolaId: string, hoje: Date, professorDonoId?: string) {
  return prisma.cobranca.findMany({
    where: {
      escolaId,
      status: { in: ['PENDENTE', 'ATRASADA'] },
      vencimento: { lt: hoje },
      ...(professorDonoId ? { professorDonoId } : {}),
    },
    orderBy: [{ vencimento: 'asc' }, { aluno: { nome: 'asc' } }],
    include: DADOS_DA_COBRANCA,
  });
}

/** Pagamentos recebidos no período (pela data do pagamento). */
export function listarPagamentosEntre(escolaId: string, inicio: Date, fim: Date) {
  return prisma.cobranca.findMany({
    where: { escolaId, status: 'PAGA', pagoEm: { gte: inicio, lt: fim } },
    select: {
      valorPagoCentavos: true,
      percentualProfessor: true,
      professorDonoId: true,
      professorDono: { select: { nome: true } },
    },
  });
}

export async function guardarCobrancaNoProvedor(
  escolaId: string,
  cobrancaId: string,
  dados: { idExterno: string; linkPagamento: string },
) {
  await prisma.cobranca.updateMany({ where: { id: cobrancaId, escolaId }, data: dados });
}

/**
 * Dá baixa na cobrança. Só muda se ela ainda não estiver paga: assim o mesmo
 * pagamento nunca é contado duas vezes. Devolve quantas mudou (0 ou 1).
 */
export async function darBaixa(
  where: { escolaId: string; id: string } | { idExterno: string },
  dados: {
    valorPagoCentavos: number;
    multaCentavos: number;
    jurosCentavos: number;
    pagoEm: Date;
    metodo: MetodoPagamento;
  },
  db: Db = prisma,
) {
  const resultado = await db.cobranca.updateMany({
    where: { ...where, status: { in: ['PENDENTE', 'ATRASADA'] } },
    data: { ...dados, status: 'PAGA' },
  });
  return resultado.count;
}

// ---------- Webhook ----------

/** Busca pela identificação do provedor (o aviso não diz de qual escola é). */
export function buscarCobrancaPeloIdExterno(idExterno: string) {
  return prisma.cobranca.findUnique({ where: { idExterno } });
}

/**
 * Anota o aviso recebido. O id do aviso é único: se o mesmo aviso chegar de novo,
 * o banco recusa (erro P2002) e quem chamou sabe que já foi processado.
 */
export async function registrarAviso(
  dados: { provedor: string; idDoAviso: string; corpo: Prisma.InputJsonValue },
  db: Db = prisma,
) {
  await db.webhookRecebido.create({
    data: {
      provedor: dados.provedor,
      idExterno: dados.idDoAviso,
      payload: dados.corpo,
      processadoEm: new Date(),
    },
  });
}

// ---------- Despesas ----------

export function listarDespesasEntre(
  escolaId: string,
  inicio: Date,
  fim: Date,
  professorDonoId?: string,
) {
  return prisma.despesa.findMany({
    where: {
      escolaId,
      data: { gte: inicio, lt: fim },
      ...(professorDonoId ? { professorDonoId } : {}),
    },
    orderBy: [{ data: 'desc' }, { criadoEm: 'desc' }],
    include: { professorDono: { select: { nome: true } } },
  });
}

export async function criarDespesa(dados: {
  escolaId: string;
  professorDonoId: string | null;
  eventoId?: string | null;
  descricao: string;
  categoria: string;
  valorCentavos: number;
  data: Date;
}) {
  await prisma.despesa.create({ data: dados });
}

// ─── Eventos ───

export function criarCobrancaDeEvento(dados: Prisma.CobrancaUncheckedCreateInput, db: Db = prisma) {
  return db.cobranca.create({ data: dados });
}

export function listarCobrancasDoEvento(escolaId: string, eventoId: string) {
  return prisma.cobranca.findMany({
    where: { escolaId, eventoId, status: { not: 'CANCELADA' } },
    select: {
      id: true,
      alunoId: true,
      status: true,
      vencimento: true,
      valorCentavos: true,
      descontoCentavos: true,
      valorPagoCentavos: true,
      percentualProfessor: true,
    },
  });
}

/** Cancela as cobranças em aberto do evento (de um aluno, ou de todos). */
export async function cancelarCobrancasAbertasDoEvento(
  escolaId: string,
  eventoId: string,
  alunoId: string | null,
  db: Db = prisma,
) {
  const { count } = await db.cobranca.updateMany({
    where: {
      escolaId,
      eventoId,
      ...(alunoId ? { alunoId } : {}),
      status: { in: ['PENDENTE', 'ATRASADA'] },
    },
    data: { status: 'CANCELADA' },
  });
  return count;
}

export function contarPagasDoEvento(escolaId: string, eventoId: string, alunoId: string | null) {
  return prisma.cobranca.count({
    where: { escolaId, eventoId, status: 'PAGA', ...(alunoId ? { alunoId } : {}) },
  });
}

export function listarDespesasDoEvento(escolaId: string, eventoId: string) {
  return prisma.despesa.findMany({
    where: { escolaId, eventoId },
    orderBy: { data: 'asc' },
  });
}
