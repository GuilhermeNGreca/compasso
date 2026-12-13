// Preenche o banco com dados FICTÍCIOS para desenvolvimento.
// Rode com: pnpm db:seed (apaga os dados atuais e cria tudo de novo).

import { loadEnvConfig } from '@next/env';
import { PrismaPg } from '@prisma/adapter-pg';
import { hashPassword } from 'better-auth/crypto';
import {
  PrismaClient,
  type Papel,
  type StatusCobranca,
  type StatusMatricula,
} from '../src/generated/prisma/client';

loadEnvConfig(process.cwd());

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

// Hoje fixo, para o seed gerar sempre os mesmos dados
const HOJE = '2026-12-12';

/** Data sem horário (vencimento, nascimento): "2026-10-05" → Date em UTC meia-noite */
function dia(iso: string): Date {
  return new Date(`${iso}T00:00:00Z`);
}

function doisDigitos(n: number): string {
  return String(n).padStart(2, '0');
}

async function limparBanco() {
  // Apaga tudo (só no desenvolvimento!) para o seed poder rodar várias vezes
  const tabelas = await prisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  const lista = tabelas.map((t) => `"public"."${t.tablename}"`).join(', ');
  if (lista) await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${lista} CASCADE`);
}

// Senha de teste de todos os usuários do seed
const SENHA_DE_TESTE = 'compasso123';
let senhaCriptografada = '';

async function criarUsuario(
  nome: string,
  email: string,
  extras: { admin?: boolean; precisaTrocarSenha?: boolean } = {},
) {
  if (!senhaCriptografada) senhaCriptografada = await hashPassword(SENHA_DE_TESTE);

  const usuario = await prisma.usuario.create({
    data: {
      nome,
      email,
      emailVerificado: true,
      ehAdminPlataforma: extras.admin ?? false,
      precisaTrocarSenha: extras.precisaTrocarSenha ?? false,
    },
  });
  // Conta de e-mail e senha no formato do Better Auth
  await prisma.conta.create({
    data: {
      usuarioId: usuario.id,
      accountId: usuario.id,
      providerId: 'credential',
      password: senhaCriptografada,
    },
  });
  return usuario;
}

async function vincular(escolaId: string, usuarioId: string, papeis: Papel[]) {
  await prisma.vinculo.createMany({
    data: papeis.map((papel) => ({ escolaId, usuarioId, papel })),
  });
}

/** Cria a matrícula e o histórico "CRIADA" (e "TRANCADA"/"CANCELADA" quando for o caso). */
async function matricular(dados: {
  escolaId: string;
  alunoId: string;
  turmaId: string;
  planoId: string;
  valorCentavos: number;
  diaVencimento: number;
  status?: StatusMatricula;
  motivoSaida?: string;
}) {
  const status = dados.status ?? 'ATIVA';
  const matricula = await prisma.matricula.create({
    data: {
      escolaId: dados.escolaId,
      alunoId: dados.alunoId,
      turmaId: dados.turmaId,
      planoId: dados.planoId,
      valorCentavos: dados.valorCentavos,
      diaVencimento: dados.diaVencimento,
      status,
      dataInicio: dia('2026-08-01'),
      dataFim: status === 'CANCELADA' ? dia('2026-11-15') : null,
      motivoSaida: dados.motivoSaida,
    },
  });

  await prisma.matriculaHistorico.create({
    data: {
      escolaId: dados.escolaId,
      matriculaId: matricula.id,
      tipo: 'CRIADA',
      criadoEm: new Date('2026-08-01T10:00:00-03:00'),
    },
  });
  if (status === 'TRANCADA' || status === 'CANCELADA') {
    await prisma.matriculaHistorico.create({
      data: {
        escolaId: dados.escolaId,
        matriculaId: matricula.id,
        tipo: status,
        detalhes: dados.motivoSaida,
        criadoEm: new Date('2026-11-15T10:00:00-03:00'),
      },
    });
  }
  return matricula;
}

/**
 * Cria as mensalidades de outubro, novembro e dezembro.
 * `atrasadas` diz quais meses ficaram sem pagamento (ex.: ['2026-11']).
 */
async function gerarMensalidades(dados: {
  escolaId: string;
  alunoId: string;
  matriculaId: string;
  valorCentavos: number;
  diaVencimento: number;
  professorDonoId: string | null;
  percentualProfessor: number;
  meses: string[];
  atrasadas?: string[];
}) {
  const nomesMeses: Record<string, string> = {
    '2026-10': 'outubro',
    '2026-11': 'novembro',
    '2026-12': 'dezembro',
  };

  for (const mes of dados.meses) {
    const vencimento = `${mes}-${doisDigitos(dados.diaVencimento)}`;
    const venceuAntesDeHoje = vencimento < HOJE;
    const ficouSemPagar = dados.atrasadas?.includes(mes) ?? false;

    let status: StatusCobranca = 'PENDENTE';
    if (venceuAntesDeHoje) status = ficouSemPagar ? 'ATRASADA' : 'PAGA';

    await prisma.cobranca.create({
      data: {
        escolaId: dados.escolaId,
        alunoId: dados.alunoId,
        matriculaId: dados.matriculaId,
        professorDonoId: dados.professorDonoId,
        percentualProfessor: dados.percentualProfessor,
        descricao: `Mensalidade de ${nomesMeses[mes] ?? mes}`,
        competencia: mes,
        valorCentavos: dados.valorCentavos,
        vencimento: dia(vencimento),
        status,
        pagoEm: status === 'PAGA' ? new Date(`${vencimento}T13:00:00Z`) : null,
        valorPagoCentavos: status === 'PAGA' ? dados.valorCentavos : null,
        metodo: status === 'PAGA' ? 'PIX' : null,
      },
    });
  }
}

async function criarEscolaGinga() {
  const escola = await prisma.escola.create({
    data: {
      nome: 'Escola Ginga',
      slug: 'escola-ginga',
      telefone: '41987654321',
      email: 'contato@escolaginga.com.br',
      cidade: 'Curitiba',
      uf: 'PR',
    },
  });
  const escolaId = escola.id;

  // Pessoas da equipe
  const marina = await criarUsuario('Marina Costa', 'marina@escolaginga.com.br');
  const rafael = await criarUsuario('Rafael Lima', 'rafael@escolaginga.com.br');
  const juliana = await criarUsuario('Juliana Prado', 'juliana@escolaginga.com.br');
  const carlos = await criarUsuario('Carlos Mendes', 'carlos@escolaginga.com.br');
  const bianca = await criarUsuario('Bianca Torres', 'bianca@escolaginga.com.br');

  await vincular(escolaId, marina.id, ['DONO', 'PROFESSOR']); // sócia e professora
  await vincular(escolaId, rafael.id, ['DONO']);
  await vincular(escolaId, juliana.id, ['GESTOR']);
  await vincular(escolaId, carlos.id, ['PROFESSOR']);
  await vincular(escolaId, bianca.id, ['PROFESSOR']);

  const profMarina = await prisma.professor.create({
    data: { escolaId, usuarioId: marina.id, nome: marina.nome, tipo: 'CONTRATADO' },
  });
  const profCarlos = await prisma.professor.create({
    data: {
      escolaId,
      usuarioId: carlos.id,
      nome: carlos.nome,
      tipo: 'CONTRATADO',
      telefone: '41991112222',
    },
  });
  const profBianca = await prisma.professor.create({
    data: {
      escolaId,
      usuarioId: bianca.id,
      nome: bianca.nome,
      tipo: 'INDEPENDENTE',
      percentualProfessor: 80,
      telefone: '41993334444',
    },
  });

  // Regras: da escola e da professora independente
  await prisma.regras.createMany({
    data: [
      { escolaId, multaAtiva: true, multaPercentual: 2, jurosAtivo: true, jurosPercentualMes: 1 },
      { escolaId, professorDonoId: profBianca.id },
    ],
  });

  // Modalidades e níveis
  const ballet = await prisma.modalidade.create({ data: { escolaId, nome: 'Ballet' } });
  const jazz = await prisma.modalidade.create({ data: { escolaId, nome: 'Jazz' } });
  const hipHop = await prisma.modalidade.create({ data: { escolaId, nome: 'Hip Hop' } });

  async function nivel(modalidadeId: string, nome: string, ordem: number) {
    return prisma.nivel.create({ data: { escolaId, modalidadeId, nome, ordem } });
  }
  const balletBaby = await nivel(ballet.id, 'Baby', 1);
  const balletInfantil = await nivel(ballet.id, 'Infantil I', 2);
  await nivel(ballet.id, 'Intermediário', 3);
  await nivel(jazz.id, 'Iniciante', 1);
  const jazzInter = await nivel(jazz.id, 'Intermediário', 2);
  const hipHopIni = await nivel(hipHop.id, 'Iniciante', 1);
  const hipHopAvan = await nivel(hipHop.id, 'Avançado', 2);

  // Turmas (a última é da professora independente: ela é a dona do dinheiro)
  async function turma(dados: {
    nome: string;
    modalidadeId: string;
    nivelId: string;
    professorId: string;
    professorDonoId?: string;
    capacidade: number;
    idadeMin?: number;
    idadeMax?: number;
    horarios: [number, string, string][];
  }) {
    const criada = await prisma.turma.create({
      data: {
        escolaId,
        nome: dados.nome,
        modalidadeId: dados.modalidadeId,
        nivelId: dados.nivelId,
        professorId: dados.professorId,
        professorDonoId: dados.professorDonoId,
        capacidade: dados.capacidade,
        idadeMin: dados.idadeMin,
        idadeMax: dados.idadeMax,
      },
    });
    await prisma.horarioTurma.createMany({
      data: dados.horarios.map(([diaSemana, horaInicio, horaFim]) => ({
        escolaId,
        turmaId: criada.id,
        diaSemana,
        horaInicio,
        horaFim,
      })),
    });
    return criada;
  }

  const tBalletBaby = await turma({
    nome: 'Ballet Baby',
    modalidadeId: ballet.id,
    nivelId: balletBaby.id,
    professorId: profMarina.id,
    capacidade: 10,
    idadeMin: 3,
    idadeMax: 5,
    horarios: [
      [2, '17:00', '17:45'],
      [4, '17:00', '17:45'],
    ],
  });
  const tBalletInfantil = await turma({
    nome: 'Ballet Infantil I',
    modalidadeId: ballet.id,
    nivelId: balletInfantil.id,
    professorId: profMarina.id,
    capacidade: 12,
    idadeMin: 6,
    idadeMax: 9,
    horarios: [
      [1, '18:00', '19:00'],
      [3, '18:00', '19:00'],
    ],
  });
  // Mesma modalidade e nível do Ballet Infantil I, em outro dia: serve para reposições
  await turma({
    nome: 'Ballet Infantil I (sábado)',
    modalidadeId: ballet.id,
    nivelId: balletInfantil.id,
    professorId: profMarina.id,
    capacidade: 10,
    idadeMin: 6,
    idadeMax: 9,
    horarios: [[6, '09:00', '10:00']],
  });
  const tJazz = await turma({
    nome: 'Jazz Intermediário',
    modalidadeId: jazz.id,
    nivelId: jazzInter.id,
    professorId: profCarlos.id,
    capacidade: 15,
    idadeMin: 14,
    horarios: [
      [1, '19:30', '21:00'],
      [3, '19:30', '21:00'],
    ],
  });
  const tHipHopTeen = await turma({
    nome: 'Hip Hop Teen',
    modalidadeId: hipHop.id,
    nivelId: hipHopIni.id,
    professorId: profCarlos.id,
    capacidade: 15,
    idadeMin: 12,
    idadeMax: 17,
    horarios: [[6, '10:00', '11:30']],
  });
  const tHipHopAvancado = await turma({
    nome: 'Hip Hop Avançado',
    modalidadeId: hipHop.id,
    nivelId: hipHopAvan.id,
    professorId: profBianca.id,
    professorDonoId: profBianca.id,
    capacidade: 12,
    idadeMin: 16,
    horarios: [
      [2, '20:00', '21:30'],
      [4, '20:00', '21:30'],
    ],
  });

  // Planos
  const planoUmaVez = await prisma.plano.create({
    data: { escolaId, nome: 'Mensal 1x por semana', valorCentavos: 16000 },
  });
  const planoDuasVezes = await prisma.plano.create({
    data: { escolaId, nome: 'Mensal 2x por semana', valorCentavos: 22000 },
  });
  const planoBianca = await prisma.plano.create({
    data: {
      escolaId,
      professorDonoId: profBianca.id,
      nome: 'Hip Hop Avançado mensal',
      valorCentavos: 20000,
    },
  });

  // Responsáveis (alguns com dois filhos). Patrícia tem login no portal.
  const patriciaUsuario = await criarUsuario('Patrícia Almeida', 'patricia@exemplo.com');
  await vincular(escolaId, patriciaUsuario.id, ['RESPONSAVEL']);

  const nomesResponsaveis = [
    'Patrícia Almeida',
    'Roberto Souza',
    'Fernanda Ribeiro',
    'Marcos Oliveira',
    'Cláudia Martins',
    'André Carvalho',
  ];
  const responsaveis = [];
  for (const [i, nome] of nomesResponsaveis.entries()) {
    responsaveis.push(
      await prisma.responsavel.create({
        data: {
          escolaId,
          nome,
          usuarioId: i === 0 ? patriciaUsuario.id : null,
          cpf: cpfFicticio(i),
          email: `${nome.split(' ')[0]?.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')}@exemplo.com`,
          telefone: `4199${doisDigitos(i)}00${doisDigitos(i + 20)}0`.slice(0, 11),
        },
      }),
    );
  }
  const [rPatricia, rRoberto, rFernanda, rMarcos, rClaudia, rAndre] = responsaveis;

  // Alunos adultos com login: Lucas (ativo) e Sofia (matrícula cancelada → bloqueada)
  // Lucas tem senha provisória: precisa trocar no primeiro acesso
  const lucasUsuario = await criarUsuario('Lucas Ferreira', 'lucas@exemplo.com', {
    precisaTrocarSenha: true,
  });
  const sofiaUsuario = await criarUsuario('Sofia Nunes', 'sofia@exemplo.com');
  await vincular(escolaId, lucasUsuario.id, ['ALUNO']);
  await vincular(escolaId, sofiaUsuario.id, ['ALUNO']);

  type AlunoSeed = {
    nome: string;
    nascimento: string;
    responsavelId?: string;
    usuarioId?: string;
    turma: { id: string; professorDonoId: string | null };
    plano: { id: string; valorCentavos: number };
    diaVencimento: number;
    status?: StatusMatricula;
    motivoSaida?: string;
    atrasadas?: string[];
  };

  const turmaEscola = (t: { id: string }) => ({ id: t.id, professorDonoId: null });
  const turmaBianca = { id: tHipHopAvancado.id, professorDonoId: profBianca.id };

  const alunosSeed: AlunoSeed[] = [
    // Irmãos: filhos da Patrícia
    {
      nome: 'Ana Beatriz Almeida',
      nascimento: '2018-04-12',
      responsavelId: rPatricia?.id,
      turma: turmaEscola(tBalletInfantil),
      plano: planoDuasVezes,
      diaVencimento: 10,
    },
    {
      nome: 'Davi Almeida',
      nascimento: '2011-09-30',
      responsavelId: rPatricia?.id,
      turma: turmaEscola(tHipHopTeen),
      plano: planoUmaVez,
      diaVencimento: 10,
      atrasadas: ['2026-12'],
    },
    // Irmãos: filhos do Roberto
    {
      nome: 'Helena Souza',
      nascimento: '2021-02-03',
      responsavelId: rRoberto?.id,
      turma: turmaEscola(tBalletBaby),
      plano: planoDuasVezes,
      diaVencimento: 5,
    },
    {
      nome: 'Miguel Souza',
      nascimento: '2012-07-21',
      responsavelId: rRoberto?.id,
      turma: turmaEscola(tHipHopTeen),
      plano: planoUmaVez,
      diaVencimento: 5,
      atrasadas: ['2026-11', '2026-12'],
    },
    // Irmãs: filhas da Fernanda
    {
      nome: 'Laura Ribeiro',
      nascimento: '2017-11-08',
      responsavelId: rFernanda?.id,
      turma: turmaEscola(tBalletInfantil),
      plano: planoDuasVezes,
      diaVencimento: 15,
    },
    {
      nome: 'Alice Ribeiro',
      nascimento: '2020-05-17',
      responsavelId: rFernanda?.id,
      turma: turmaEscola(tBalletBaby),
      plano: planoDuasVezes,
      diaVencimento: 15,
    },
    {
      nome: 'Valentina Oliveira',
      nascimento: '2019-01-25',
      responsavelId: rMarcos?.id,
      turma: turmaEscola(tBalletInfantil),
      plano: planoDuasVezes,
      diaVencimento: 20,
    },
    {
      nome: 'Pedro Martins',
      nascimento: '2010-03-14',
      responsavelId: rClaudia?.id,
      turma: turmaEscola(tHipHopTeen),
      plano: planoUmaVez,
      diaVencimento: 10,
      status: 'TRANCADA',
      motivoSaida: 'Viagem da família',
    },
    {
      nome: 'Isabela Carvalho',
      nascimento: '2018-08-09',
      responsavelId: rAndre?.id,
      turma: turmaEscola(tBalletInfantil),
      plano: planoDuasVezes,
      diaVencimento: 5,
    },
    {
      nome: 'Manuela Carvalho',
      nascimento: '2021-12-01',
      responsavelId: rAndre?.id,
      turma: turmaEscola(tBalletBaby),
      plano: planoDuasVezes,
      diaVencimento: 5,
      atrasadas: ['2026-12'],
    },
    // Adultos
    {
      nome: 'Lucas Ferreira',
      nascimento: '1995-06-02',
      usuarioId: lucasUsuario.id,
      turma: turmaBianca,
      plano: planoBianca,
      diaVencimento: 10,
    },
    {
      nome: 'Sofia Nunes',
      nascimento: '1998-10-19',
      usuarioId: sofiaUsuario.id,
      turma: turmaEscola(tJazz),
      plano: planoDuasVezes,
      diaVencimento: 10,
      status: 'CANCELADA',
      motivoSaida: 'Mudou de cidade',
    },
    {
      nome: 'Gabriela Lima',
      nascimento: '2000-02-11',
      turma: turmaEscola(tJazz),
      plano: planoDuasVezes,
      diaVencimento: 1,
      atrasadas: ['2026-12'],
    },
    {
      nome: 'Bruno Carvalho',
      nascimento: '1997-04-27',
      turma: turmaBianca,
      plano: planoBianca,
      diaVencimento: 5,
      atrasadas: ['2026-11', '2026-12'],
    },
    {
      nome: 'Carolina Mendes',
      nascimento: '1993-12-30',
      turma: turmaEscola(tJazz),
      plano: planoDuasVezes,
      diaVencimento: 15,
    },
    {
      nome: 'Thiago Rocha',
      nascimento: '2001-09-05',
      turma: turmaBianca,
      plano: planoBianca,
      diaVencimento: 15,
    },
    {
      nome: 'Juliana Freitas',
      nascimento: '1990-03-22',
      turma: turmaEscola(tJazz),
      plano: planoDuasVezes,
      diaVencimento: 20,
    },
    {
      nome: 'Rafaela Dias',
      nascimento: '2003-07-13',
      turma: turmaBianca,
      plano: planoBianca,
      diaVencimento: 20,
    },
    {
      nome: 'Eduardo Pires',
      nascimento: '1999-01-08',
      turma: turmaEscola(tJazz),
      plano: planoDuasVezes,
      diaVencimento: 10,
    },
    {
      nome: 'Camila Teixeira',
      nascimento: '1996-05-29',
      turma: turmaBianca,
      plano: planoBianca,
      diaVencimento: 10,
    },
    {
      nome: 'Nicolas Barros',
      nascimento: '2009-10-02',
      turma: turmaEscola(tHipHopTeen),
      plano: planoUmaVez,
      diaVencimento: 15,
    },
    {
      nome: 'Lívia Moreira',
      nascimento: '2010-12-18',
      turma: turmaEscola(tHipHopTeen),
      plano: planoUmaVez,
      diaVencimento: 20,
    },
    {
      nome: 'Heitor Duarte',
      nascimento: '2008-06-06',
      turma: turmaEscola(tHipHopTeen),
      plano: planoUmaVez,
      diaVencimento: 5,
    },
    {
      nome: 'Elisa Ramos',
      nascimento: '1994-08-15',
      turma: turmaEscola(tJazz),
      plano: planoDuasVezes,
      diaVencimento: 1,
    },
    {
      nome: 'Felipe Antunes',
      nascimento: '2002-11-11',
      turma: turmaBianca,
      plano: planoBianca,
      diaVencimento: 1,
    },
  ];

  const alunosCriados = [];
  for (const [i, dados] of alunosSeed.entries()) {
    const status = dados.status ?? 'ATIVA';
    const aluno = await prisma.aluno.create({
      data: {
        escolaId,
        nome: dados.nome,
        dataNascimento: dia(dados.nascimento),
        // Adulto (sem responsável) paga por conta própria: precisa de CPF para o Asaas
        cpf: dados.responsavelId ? null : cpfFicticio(500 + i),
        responsavelId: dados.responsavelId,
        usuarioId: dados.usuarioId,
        status: status === 'CANCELADA' ? 'INATIVO' : 'ATIVO',
      },
    });
    const matricula = await matricular({
      escolaId,
      alunoId: aluno.id,
      turmaId: dados.turma.id,
      planoId: dados.plano.id,
      valorCentavos: dados.plano.valorCentavos,
      diaVencimento: dados.diaVencimento,
      status,
      motivoSaida: dados.motivoSaida,
    });

    // Trancada ou cancelada para de gerar mensalidades: só tem a de outubro
    const meses = status === 'ATIVA' ? ['2026-10', '2026-11', '2026-12'] : ['2026-10'];
    await gerarMensalidades({
      escolaId,
      alunoId: aluno.id,
      matriculaId: matricula.id,
      valorCentavos: dados.plano.valorCentavos,
      diaVencimento: dados.diaVencimento,
      professorDonoId: dados.turma.professorDonoId,
      percentualProfessor: dados.turma.professorDonoId ? profBianca.percentualProfessor : 0,
      meses,
      atrasadas: dados.atrasadas,
    });
    alunosCriados.push({ aluno, turmaId: dados.turma.id, status });
  }

  // Despesas da escola e da independente
  await prisma.despesa.createMany({
    data: [
      {
        escolaId,
        descricao: 'Aluguel de dezembro',
        categoria: 'Aluguel',
        valorCentavos: 450000,
        data: dia('2026-12-05'),
      },
      {
        escolaId,
        descricao: 'Conta de luz',
        categoria: 'Contas',
        valorCentavos: 38000,
        data: dia('2026-12-08'),
      },
      {
        escolaId,
        descricao: 'Aluguel de novembro',
        categoria: 'Aluguel',
        valorCentavos: 450000,
        data: dia('2026-11-05'),
      },
      {
        escolaId,
        professorDonoId: profBianca.id,
        descricao: 'Caixa de som portátil',
        categoria: 'Equipamento',
        valorCentavos: 89900,
        data: dia('2026-11-20'),
      },
    ],
  });

  // Calendário: feriados
  await prisma.diaSemAula.createMany({
    data: [
      { escolaId, data: dia('2026-11-02'), tipo: 'FERIADO', descricao: 'Finados' },
      { escolaId, data: dia('2026-11-20'), tipo: 'FERIADO', descricao: 'Dia da Consciência Negra' },
    ],
  });

  // Presenças da última semana no Ballet Infantil I (segunda 07/12 e quarta 09/12)
  const alunosBalletInfantil = alunosCriados.filter(
    (a) => a.turmaId === tBalletInfantil.id && a.status === 'ATIVA',
  );
  for (const data of ['2026-12-07', '2026-12-09']) {
    for (const [i, { aluno }] of alunosBalletInfantil.entries()) {
      const falta = data === '2026-12-09' && i === 0;
      const presenca = await prisma.presenca.create({
        data: {
          escolaId,
          turmaId: tBalletInfantil.id,
          alunoId: aluno.id,
          data: dia(data),
          situacao: falta ? 'FALTA' : 'PRESENTE',
          registradoPorId: marina.id,
        },
      });
      // A falta gera um crédito de reposição válido por 30 dias
      if (falta) {
        await prisma.reposicao.create({
          data: {
            escolaId,
            alunoId: aluno.id,
            turmaOrigemId: tBalletInfantil.id,
            dataFalta: dia(data),
            presencaFaltaId: presenca.id,
            expiraEm: dia('2027-01-08'),
          },
        });
      }
    }
  }

  // Avisos
  await prisma.aviso.createMany({
    data: [
      {
        escolaId,
        autorId: juliana.id,
        titulo: 'Recesso de fim de ano',
        mensagem: 'Não haverá aulas entre 22/12 e 05/01. Boas festas!',
      },
      {
        escolaId,
        turmaId: tBalletInfantil.id,
        autorId: marina.id,
        titulo: 'Ensaio do espetáculo',
        mensagem: 'Sábado, 13/12, às 14h no teatro. Chegar 30 minutos antes.',
      },
    ],
  });

  // Leads
  await prisma.lead.createMany({
    data: [
      {
        escolaId,
        nome: 'Renata Gomes',
        telefone: '41998887777',
        modalidadeInteresse: 'Ballet',
        origem: 'Instagram',
        status: 'NOVO',
      },
      {
        escolaId,
        nome: 'Paulo Henrique',
        telefone: '41997776666',
        modalidadeInteresse: 'Hip Hop',
        origem: 'Indicação',
        status: 'CONTATADO',
      },
      {
        escolaId,
        nome: 'Marta Silveira',
        email: 'marta@exemplo.com',
        modalidadeInteresse: 'Jazz',
        origem: 'Site',
        status: 'AULA_EXPERIMENTAL',
        // Quarta, 16/12, 19h30 (horário de Brasília) no Jazz Intermediário
        dataAulaExperimental: new Date('2026-12-16T22:30:00Z'),
        turmaExperimentalId: tJazz.id,
      },
      {
        escolaId,
        nome: 'Igor Fontes',
        telefone: '41996665555',
        modalidadeInteresse: 'Hip Hop',
        origem: 'Instagram',
        status: 'MATRICULADO',
      },
      {
        escolaId,
        nome: 'Clara Vidal',
        telefone: '41995554444',
        modalidadeInteresse: 'Ballet',
        origem: 'Panfleto',
        status: 'PERDIDO',
        motivoPerda: 'Achou o horário ruim',
      },
    ],
  });

  // Evento: espetáculo de fim de ano
  const espetaculo = await prisma.evento.create({
    data: {
      escolaId,
      nome: 'Espetáculo de fim de ano',
      data: new Date('2026-12-13T22:00:00Z'),
      local: 'Teatro Municipal',
      descricao: 'Apresentação de todas as turmas.',
    },
  });
  await prisma.eventoParticipante.createMany({
    data: alunosBalletInfantil.map(({ aluno }) => ({
      escolaId,
      eventoId: espetaculo.id,
      alunoId: aluno.id,
    })),
  });

  return escola;
}

/** Segunda escola, pequena, só para testar o isolamento entre escolas. */
async function criarStudioPassoLivre() {
  const escola = await prisma.escola.create({
    data: { nome: 'Studio Passo Livre', slug: 'studio-passo-livre', cidade: 'Londrina', uf: 'PR' },
  });
  const escolaId = escola.id;

  const dono = await criarUsuario('Otávio Reis', 'otavio@passolivre.com.br');
  await vincular(escolaId, dono.id, ['DONO', 'PROFESSOR']);
  const professor = await prisma.professor.create({
    data: { escolaId, usuarioId: dono.id, nome: dono.nome, tipo: 'CONTRATADO' },
  });
  await prisma.regras.create({ data: { escolaId } });

  const salao = await prisma.modalidade.create({ data: { escolaId, nome: 'Dança de Salão' } });
  const turma = await prisma.turma.create({
    data: {
      escolaId,
      modalidadeId: salao.id,
      professorId: professor.id,
      nome: 'Salão Iniciante',
      capacidade: 20,
    },
  });
  await prisma.horarioTurma.create({
    data: { escolaId, turmaId: turma.id, diaSemana: 5, horaInicio: '20:00', horaFim: '21:30' },
  });
  const plano = await prisma.plano.create({
    data: { escolaId, nome: 'Mensal', valorCentavos: 15000 },
  });

  for (const nome of ['Roberta Campos', 'Sérgio Nogueira', 'Tânia Araújo']) {
    const aluno = await prisma.aluno.create({ data: { escolaId, nome } });
    const matricula = await matricular({
      escolaId,
      alunoId: aluno.id,
      turmaId: turma.id,
      planoId: plano.id,
      valorCentavos: plano.valorCentavos,
      diaVencimento: 10,
    });
    await gerarMensalidades({
      escolaId,
      alunoId: aluno.id,
      matriculaId: matricula.id,
      valorCentavos: plano.valorCentavos,
      diaVencimento: 10,
      professorDonoId: null,
      percentualProfessor: 0,
      meses: ['2026-10', '2026-11', '2026-12'],
    });
  }
  return escola;
}

/** CPF fictício, mas com os dígitos verificadores certos (o Asaas recusa CPF inválido). */
function cpfFicticio(n: number) {
  const base = `${100 + n}456789`.split('').map(Number);
  for (const tamanho of [9, 10]) {
    const soma = base.slice(0, tamanho).reduce((t, d, i) => t + d * (tamanho + 1 - i), 0);
    const resto = (soma * 10) % 11;
    base.push(resto === 10 ? 0 : resto);
  }
  return base.join('');
}

async function main() {
  console.log('Limpando o banco...');
  await limparBanco();

  console.log('Criando admin da plataforma...');
  await criarUsuario('Admin Compasso', 'admin@compasso.dev', { admin: true });

  console.log('Criando Escola Ginga...');
  await criarEscolaGinga();

  console.log('Criando Studio Passo Livre...');
  await criarStudioPassoLivre();

  console.log('Pronto! Dados fictícios criados.');
}

main()
  .catch((erro: unknown) => {
    console.error(erro);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
