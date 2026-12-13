import type { StatusMatricula } from '@/generated/prisma/client';
import { dataDoBancoParaIso, hojeIso, isoParaDataDoBanco } from '@/lib/dayjs';
import { formatarMoeda } from '@/lib/format';
import { emTransacao } from '@/lib/transacao';
import * as alunosService from '@/modules/alunos/alunos.service';
import * as financeiroService from '@/modules/financeiro/financeiro.service';
import * as professoresService from '@/modules/professores/professores.service';
import * as turmasService from '@/modules/turmas/turmas.service';
import * as matriculasRepository from './matriculas.repository';
import type { DadosMatricula, DadosPlano } from './matriculas.schemas';

export class ErroMatricula extends Error {}

export const NOMES_PERIODICIDADE = {
  MENSAL: 'Mensal',
  TRIMESTRAL: 'Trimestral',
  SEMESTRAL: 'Semestral',
  ANUAL: 'Anual',
} as const;

// ---------- Planos ----------

export async function listarPlanos(escolaId: string) {
  const planos = await matriculasRepository.listarPlanos(escolaId);
  return planos.map((p) => ({
    id: p.id,
    nome: p.nome,
    valorCentavos: p.valorCentavos,
    periodicidade: p.periodicidade,
    professorDonoId: p.professorDonoId,
    donoDoDinheiro: p.professorDono?.nome ?? null,
    ativo: p.ativo,
    matriculasAtivas: p._count.matriculas,
  }));
}

/** Plano é da escola (dono vazio) ou de um professor independente ativo. */
async function conferirDonoDoPlano(escolaId: string, professorDonoId: string | null) {
  if (!professorDonoId) return;
  const dono = await professoresService.buscarProfessor(escolaId, professorDonoId);
  if (!dono || !dono.ativo || dono.tipo !== 'INDEPENDENTE') {
    throw new ErroMatricula('O dono do plano precisa ser a escola ou um professor independente.');
  }
}

export async function criarPlano(escolaId: string, dados: DadosPlano) {
  await conferirDonoDoPlano(escolaId, dados.professorDonoId);
  await matriculasRepository.criarPlano(escolaId, dados);
}

/**
 * Mudar o valor do plano não muda as matrículas que já existem:
 * o valor é copiado para a matrícula no momento em que ela é feita.
 */
export async function atualizarPlano(
  escolaId: string,
  planoId: string,
  dados: DadosPlano & { ativo: boolean },
) {
  const atual = await matriculasRepository.buscarPlano(escolaId, planoId);
  if (!atual) throw new ErroMatricula('Plano não encontrado.');
  if (atual.professorDonoId !== dados.professorDonoId) {
    throw new ErroMatricula('O dono do dinheiro de um plano não muda. Crie um plano novo.');
  }
  await matriculasRepository.atualizarPlano(escolaId, planoId, dados);
}

// ---------- Opções do formulário ----------

export async function opcoesDeMatricula(escolaId: string) {
  const [alunos, turmas, planos] = await Promise.all([
    alunosService.listarAlunosAtivosParaEscolha(escolaId),
    turmasService.listarTurmasDaEscola(escolaId),
    listarPlanos(escolaId),
  ]);
  return {
    alunos,
    turmas: turmas
      .filter((t) => t.ativa)
      .map((t) => ({
        id: t.id,
        nome: t.nome,
        vagas: t.capacidade - t.ocupadas,
        professorDonoId: t.professorDonoId,
      })),
    planos: planos
      .filter((p) => p.ativo)
      .map((p) => ({
        id: p.id,
        nome: p.nome,
        valorCentavos: p.valorCentavos,
        professorDonoId: p.professorDonoId,
      })),
  };
}

// ---------- Matrículas ----------

export async function listarMatriculas(escolaId: string, status: StatusMatricula) {
  const [matriculas, contagem] = await Promise.all([
    matriculasRepository.listarMatriculas(escolaId, status),
    matriculasRepository.contarMatriculasPorStatus(escolaId),
  ]);
  const total = (s: StatusMatricula) => contagem.find((c) => c.status === s)?._count ?? 0;
  return {
    totais: { ATIVA: total('ATIVA'), TRANCADA: total('TRANCADA'), CANCELADA: total('CANCELADA') },
    matriculas: matriculas.map((m) => ({
      id: m.id,
      aluno: m.aluno.nome,
      turma: m.turma.nome,
      plano: m.plano.nome,
      mensalidadeCentavos: m.valorCentavos - m.descontoCentavos,
      diaVencimento: m.diaVencimento,
      dataInicio: dataDoBancoParaIso(m.dataInicio),
      dataFim: m.dataFim ? dataDoBancoParaIso(m.dataFim) : null,
    })),
  };
}

export async function buscarMatricula(escolaId: string, matriculaId: string) {
  const m = await matriculasRepository.buscarMatricula(escolaId, matriculaId);
  if (!m) return null;
  return {
    id: m.id,
    status: m.status,
    aluno: m.aluno,
    turma: m.turma,
    plano: m.plano,
    valorCentavos: m.valorCentavos,
    descontoCentavos: m.descontoCentavos,
    diaVencimento: m.diaVencimento,
    dataInicio: dataDoBancoParaIso(m.dataInicio),
    dataFim: m.dataFim ? dataDoBancoParaIso(m.dataFim) : null,
    motivoSaida: m.motivoSaida,
    matriculaAnteriorId: m.matriculaAnterior?.id ?? null,
    reativadaEmId: m.reativadaEm?.id ?? null,
    historico: m.historico.map((h) => ({
      id: h.id,
      tipo: h.tipo,
      detalhes: h.detalhes,
      feitoPor: h.feitoPor?.nome ?? null,
      criadoEm: h.criadoEm.toISOString(),
    })),
  };
}

/** Turma ativa, com vaga e do mesmo dono do dinheiro (quando informado). */
async function conferirTurma(escolaId: string, turmaId: string) {
  const turma = await turmasService.buscarTurma(escolaId, turmaId);
  if (!turma || !turma.ativa) throw new ErroMatricula('Turma não encontrada ou arquivada.');
  if (turma.ocupadas >= turma.capacidade) {
    throw new ErroMatricula(`A turma ${turma.nome} está lotada.`);
  }
  return turma;
}

/**
 * Confere tudo o que uma matrícula nova precisa e devolve a turma e o plano.
 * O plano precisa ser do mesmo dono do dinheiro da turma: as mensalidades
 * vão para o dono da turma, com o preço do plano dele.
 */
async function conferirNovaMatricula(escolaId: string, dados: DadosMatricula) {
  const aluno = await alunosService.buscarAluno(escolaId, dados.alunoId);
  if (!aluno) throw new ErroMatricula('Aluno não encontrado.');
  if (aluno.status !== 'ATIVO') {
    throw new ErroMatricula('O cadastro deste aluno está inativo. Reative o aluno antes.');
  }

  const turma = await conferirTurma(escolaId, dados.turmaId);
  const jaTem = await matriculasRepository.buscarMatriculaAbertaNaTurma(
    escolaId,
    dados.alunoId,
    dados.turmaId,
  );
  if (jaTem) throw new ErroMatricula(`${aluno.nome} já tem matrícula em ${turma.nome}.`);

  const plano = await matriculasRepository.buscarPlano(escolaId, dados.planoId);
  if (!plano || !plano.ativo) throw new ErroMatricula('Plano não encontrado ou arquivado.');
  if (plano.professorDonoId !== turma.professorDonoId) {
    throw new ErroMatricula(
      'O plano precisa ser do mesmo dono do dinheiro da turma (escola ou o professor independente).',
    );
  }
  if (dados.descontoCentavos > plano.valorCentavos) {
    throw new ErroMatricula('O desconto não pode ser maior que o valor do plano.');
  }
  return { turma, plano };
}

function descreverMatricula(turma: string, plano: string, valor: number, desconto: number) {
  const descontoTexto = desconto > 0 ? `, desconto de ${formatarMoeda(desconto)}` : '';
  return `Turma ${turma}. Plano ${plano} (${formatarMoeda(valor)}${descontoTexto}).`;
}

export async function matricular(escolaId: string, feitoPorId: string, dados: DadosMatricula) {
  const { turma, plano } = await conferirNovaMatricula(escolaId, dados);

  return emTransacao(async (tx) => {
    const matricula = await matriculasRepository.criarMatricula(
      {
        escolaId,
        alunoId: dados.alunoId,
        turmaId: dados.turmaId,
        planoId: dados.planoId,
        // Copiado do plano agora: mudanças futuras no plano não alteram esta matrícula
        valorCentavos: plano.valorCentavos,
        descontoCentavos: dados.descontoCentavos,
        diaVencimento: dados.diaVencimento,
        dataInicio: isoParaDataDoBanco(dados.dataInicio),
        matriculaAnteriorId: null,
      },
      tx,
    );
    await matriculasRepository.registrarHistorico(
      {
        escolaId,
        matriculaId: matricula.id,
        tipo: 'CRIADA',
        detalhes: descreverMatricula(
          turma.nome,
          plano.nome,
          plano.valorCentavos,
          dados.descontoCentavos,
        ),
        feitoPorId,
      },
      tx,
    );
    return matricula;
  });
}

async function buscarParaMudar(escolaId: string, matriculaId: string) {
  const matricula = await matriculasRepository.buscarMatricula(escolaId, matriculaId);
  if (!matricula) throw new ErroMatricula('Matrícula não encontrada.');
  return matricula;
}

/** Trancada: o aluno sai da turma por um tempo, libera a vaga e para de gerar mensalidades. */
export async function trancar(
  escolaId: string,
  feitoPorId: string,
  matriculaId: string,
  motivo: string | null,
) {
  const matricula = await buscarParaMudar(escolaId, matriculaId);
  if (matricula.status !== 'ATIVA')
    throw new ErroMatricula('Só matrícula ativa pode ser trancada.');

  await emTransacao(async (tx) => {
    await matriculasRepository.atualizarMatricula(
      escolaId,
      matriculaId,
      { status: 'TRANCADA' },
      tx,
    );
    await matriculasRepository.registrarHistorico(
      { escolaId, matriculaId, tipo: 'TRANCADA', detalhes: motivo, feitoPorId },
      tx,
    );
  });
}

export async function destrancar(escolaId: string, feitoPorId: string, matriculaId: string) {
  const matricula = await buscarParaMudar(escolaId, matriculaId);
  if (matricula.status !== 'TRANCADA') {
    throw new ErroMatricula('Só matrícula trancada pode ser destrancada.');
  }
  // A vaga foi liberada ao trancar: a turma pode ter lotado nesse meio-tempo
  await conferirTurma(escolaId, matricula.turmaId);

  await emTransacao(async (tx) => {
    await matriculasRepository.atualizarMatricula(escolaId, matriculaId, { status: 'ATIVA' }, tx);
    await matriculasRepository.registrarHistorico(
      { escolaId, matriculaId, tipo: 'DESTRANCADA', detalhes: null, feitoPorId },
      tx,
    );
  });
}

/**
 * Troca de turma mantendo a mesma matrícula (plano, valor e vencimento).
 * Só entre turmas do mesmo dono do dinheiro; para outro dono, cancele e faça uma matrícula nova.
 */
export async function trocarTurma(
  escolaId: string,
  feitoPorId: string,
  matriculaId: string,
  novaTurmaId: string,
) {
  const matricula = await buscarParaMudar(escolaId, matriculaId);
  if (matricula.status !== 'ATIVA') {
    throw new ErroMatricula('Só matrícula ativa pode trocar de turma.');
  }
  if (novaTurmaId === matricula.turmaId) throw new ErroMatricula('O aluno já está nessa turma.');

  const nova = await conferirTurma(escolaId, novaTurmaId);
  if (nova.professorDonoId !== matricula.turma.professorDonoId) {
    throw new ErroMatricula(
      'A nova turma é de outro dono do dinheiro. Cancele esta matrícula e faça uma nova.',
    );
  }
  const jaTem = await matriculasRepository.buscarMatriculaAbertaNaTurma(
    escolaId,
    matricula.aluno.id,
    novaTurmaId,
  );
  if (jaTem) throw new ErroMatricula(`${matricula.aluno.nome} já tem matrícula em ${nova.nome}.`);

  await emTransacao(async (tx) => {
    await matriculasRepository.atualizarMatricula(escolaId, matriculaId, { turmaId: nova.id }, tx);
    await matriculasRepository.registrarHistorico(
      {
        escolaId,
        matriculaId,
        tipo: 'TROCA_TURMA',
        detalhes: `De ${matricula.turma.nome} para ${nova.nome}.`,
        feitoPorId,
      },
      tx,
    );
  });
}

/** Cancelada: o aluno sai de vez. As mensalidades já geradas continuam (o débito não some). */
export async function cancelar(
  escolaId: string,
  feitoPorId: string,
  matriculaId: string,
  motivo: string | null,
) {
  const matricula = await buscarParaMudar(escolaId, matriculaId);
  if (matricula.status === 'CANCELADA') throw new ErroMatricula('Esta matrícula já foi cancelada.');

  await emTransacao(async (tx) => {
    await matriculasRepository.atualizarMatricula(
      escolaId,
      matriculaId,
      { status: 'CANCELADA', dataFim: isoParaDataDoBanco(hojeIso()), motivoSaida: motivo },
      tx,
    );
    await matriculasRepository.registrarHistorico(
      { escolaId, matriculaId, tipo: 'CANCELADA', detalhes: motivo, feitoPorId },
      tx,
    );
  });
}

/**
 * Prepara a reativação de uma matrícula cancelada: sugestão pré-preenchida
 * (com o preço ATUAL do plano) e avisos de débito antigo e de turma.
 */
export async function prepararReativacao(escolaId: string, matriculaId: string) {
  const anterior = await buscarParaMudar(escolaId, matriculaId);
  if (anterior.status !== 'CANCELADA') {
    throw new ErroMatricula('Só matrícula cancelada pode ser reativada.');
  }
  if (anterior.reativadaEm) throw new ErroMatricula('Esta matrícula já foi reativada.');

  const avisos: string[] = [];
  if (anterior.aluno.status !== 'ATIVO') {
    avisos.push('O cadastro do aluno está inativo. Reative o aluno antes de matricular.');
  }

  const debitos = await financeiroService.resumoDeDebitos(escolaId, anterior.aluno.id);
  if (debitos.quantidade > 0) {
    avisos.push(
      `${anterior.aluno.nome} tem ${debitos.quantidade} mensalidade(s) em atraso, somando ${formatarMoeda(debitos.totalCentavos)}.`,
    );
  }

  const turma = await turmasService.buscarTurma(escolaId, anterior.turmaId);
  let turmaSugerida: string | null = anterior.turmaId;
  if (!turma || !turma.ativa) {
    avisos.push(`A turma ${anterior.turma.nome} não existe mais. Escolha outra turma.`);
    turmaSugerida = null;
  } else if (turma.ocupadas >= turma.capacidade) {
    avisos.push(`A turma ${turma.nome} está lotada. Escolha outra turma.`);
    turmaSugerida = null;
  }

  const plano = await matriculasRepository.buscarPlano(escolaId, anterior.planoId);
  if (plano?.ativo && plano.valorCentavos !== anterior.valorCentavos) {
    avisos.push(
      `O plano ${plano.nome} mudou de ${formatarMoeda(anterior.valorCentavos)} para ${formatarMoeda(plano.valorCentavos)}. A nova matrícula usa o preço atual.`,
    );
  }

  return {
    anteriorId: anterior.id,
    avisos,
    sugestao: {
      alunoId: anterior.aluno.id,
      turmaId: turmaSugerida,
      planoId: plano?.ativo ? plano.id : null,
      diaVencimento: anterior.diaVencimento,
      descontoCentavos: anterior.descontoCentavos,
    },
  };
}

/** Reativar cria uma matrícula NOVA ligada à anterior, com o preço atual do plano. */
export async function reativar(
  escolaId: string,
  feitoPorId: string,
  anteriorId: string,
  dados: DadosMatricula,
) {
  const anterior = await buscarParaMudar(escolaId, anteriorId);
  if (anterior.status !== 'CANCELADA' || anterior.reativadaEm) {
    throw new ErroMatricula('Esta matrícula não pode ser reativada.');
  }
  if (anterior.aluno.id !== dados.alunoId) {
    throw new ErroMatricula('A reativação precisa ser do mesmo aluno.');
  }
  const { turma, plano } = await conferirNovaMatricula(escolaId, dados);

  return emTransacao(async (tx) => {
    const matricula = await matriculasRepository.criarMatricula(
      {
        escolaId,
        alunoId: dados.alunoId,
        turmaId: dados.turmaId,
        planoId: dados.planoId,
        valorCentavos: plano.valorCentavos,
        descontoCentavos: dados.descontoCentavos,
        diaVencimento: dados.diaVencimento,
        dataInicio: isoParaDataDoBanco(dados.dataInicio),
        matriculaAnteriorId: anterior.id,
      },
      tx,
    );
    await matriculasRepository.registrarHistorico(
      {
        escolaId,
        matriculaId: matricula.id,
        tipo: 'REATIVADA',
        detalhes: descreverMatricula(
          turma.nome,
          plano.nome,
          plano.valorCentavos,
          dados.descontoCentavos,
        ),
        feitoPorId,
      },
      tx,
    );
    return matricula;
  });
}

/** Alunos com matrícula ativa na turma (para a lista da turma e a chamada). */
export async function listarAlunosAtivosDaTurma(escolaId: string, turmaId: string) {
  const matriculas = await matriculasRepository.listarMatriculasAtivasDaTurma(escolaId, turmaId);
  return matriculas.map((m) => ({
    id: m.aluno.id,
    nome: m.aluno.nome,
    dataNascimento: m.aluno.dataNascimento ? dataDoBancoParaIso(m.aluno.dataNascimento) : null,
    observacoesSaude: m.aluno.observacoesSaude,
  }));
}

/** Ids das turmas em que o aluno tem matrícula ativa. */
export async function turmasDoAluno(escolaId: string, alunoId: string) {
  const matriculas = await matriculasRepository.listarTurmasComMatriculaAtiva(escolaId, alunoId);
  return new Set(matriculas.map((m) => m.turmaId));
}
