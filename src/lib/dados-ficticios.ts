// Dados FICTÍCIOS usados só para desenhar as telas (Etapa 3).
// Na Etapa 6 estes dados são trocados pelos dados reais do banco.

export type StatusMensalidade = 'EM_DIA' | 'EM_ATRASO' | 'A_VENCER';

export type AlunoFicticio = {
  id: string;
  nome: string;
  turma: string;
  vencimento: string;
  status: StatusMensalidade;
};

export const alunosFicticios: AlunoFicticio[] = [
  {
    id: '1',
    nome: 'Ana Beatriz Souza',
    turma: 'Ballet Infantil I',
    vencimento: '2026-12-10',
    status: 'EM_DIA',
  },
  {
    id: '2',
    nome: 'Bruno Carvalho',
    turma: 'Hip Hop Teen',
    vencimento: '2026-12-05',
    status: 'EM_ATRASO',
  },
  {
    id: '3',
    nome: 'Carolina Mendes',
    turma: 'Jazz Intermediário',
    vencimento: '2026-12-15',
    status: 'A_VENCER',
  },
  {
    id: '4',
    nome: 'Davi Oliveira',
    turma: 'Ballet Infantil I',
    vencimento: '2026-12-10',
    status: 'EM_DIA',
  },
  {
    id: '5',
    nome: 'Elisa Ramos',
    turma: 'Dança de Salão',
    vencimento: '2026-12-20',
    status: 'A_VENCER',
  },
  {
    id: '6',
    nome: 'Felipe Antunes',
    turma: 'Hip Hop Teen',
    vencimento: '2026-12-05',
    status: 'EM_DIA',
  },
  {
    id: '7',
    nome: 'Gabriela Lima',
    turma: 'Jazz Intermediário',
    vencimento: '2026-12-01',
    status: 'EM_ATRASO',
  },
  {
    id: '8',
    nome: 'Heitor Duarte',
    turma: 'Dança de Salão',
    vencimento: '2026-12-20',
    status: 'EM_DIA',
  },
];

export const indicadoresFicticios = {
  alunosAtivos: 124,
  recebidoNoMesCentavos: 1834500,
  emAtrasoCentavos: 289000,
  novosLeads: 9,
};

export type EscolaFicticia = {
  id: string;
  nome: string;
  status: 'ATIVA' | 'BLOQUEADA';
  independentesUsados: number;
  limiteIndependentes: number;
};

export const escolasFicticias: EscolaFicticia[] = [
  {
    id: '1',
    nome: 'Escola Ginga',
    status: 'ATIVA',
    independentesUsados: 1,
    limiteIndependentes: 3,
  },
  {
    id: '2',
    nome: 'Studio Passo Livre',
    status: 'ATIVA',
    independentesUsados: 3,
    limiteIndependentes: 3,
  },
  {
    id: '3',
    nome: 'Ballet Aurora',
    status: 'BLOQUEADA',
    independentesUsados: 0,
    limiteIndependentes: 3,
  },
];

export type MensalidadeFicticia = {
  id: string;
  descricao: string;
  aluno: string;
  vencimento: string;
  valorCentavos: number;
  status: StatusMensalidade;
};

export const mensalidadesFicticias: MensalidadeFicticia[] = [
  {
    id: '1',
    descricao: 'Mensalidade de dezembro',
    aluno: 'Ana Beatriz',
    vencimento: '2026-12-10',
    valorCentavos: 18000,
    status: 'A_VENCER',
  },
  {
    id: '2',
    descricao: 'Mensalidade de novembro',
    aluno: 'Ana Beatriz',
    vencimento: '2026-11-10',
    valorCentavos: 18000,
    status: 'EM_DIA',
  },
  {
    id: '3',
    descricao: 'Mensalidade de dezembro',
    aluno: 'Davi',
    vencimento: '2026-12-10',
    valorCentavos: 16000,
    status: 'EM_ATRASO',
  },
];

export type AulaFicticia = { dia: string; horario: string; turma: string; sala: string };

export const horariosFicticios: AulaFicticia[] = [
  { dia: 'Segunda', horario: '18:00 – 19:00', turma: 'Ballet Infantil I', sala: 'Sala 1' },
  { dia: 'Quarta', horario: '18:00 – 19:00', turma: 'Ballet Infantil I', sala: 'Sala 1' },
  { dia: 'Sábado', horario: '10:00 – 11:30', turma: 'Hip Hop Teen', sala: 'Sala 2' },
];

export const avisosFicticios = [
  {
    id: '1',
    titulo: 'Ensaio do espetáculo de fim de ano',
    mensagem: 'Sábado, 13/12, às 14h no teatro municipal. Chegar 30 minutos antes.',
    data: '2026-12-08',
  },
  {
    id: '2',
    titulo: 'Recesso de fim de ano',
    mensagem: 'Não haverá aulas entre 22/12 e 05/01.',
    data: '2026-12-01',
  },
];
