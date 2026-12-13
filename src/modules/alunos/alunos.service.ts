import type { StatusAluno } from '@/generated/prisma/client';
import { dataDoBancoParaIso, hojeIso, isoParaDataDoBanco } from '@/lib/dayjs';
import { emTransacao } from '@/lib/transacao';
import * as usuariosService from '@/modules/usuarios/usuarios.service';
import { situacaoDoAluno, type SituacaoAluno } from '@/modules/financeiro/situacao';
import * as alunosRepository from './alunos.repository';
import type { DadosAluno, NovoAluno } from './alunos.schemas';
import { calcularIdade } from './idade';

export type LinhaAluno = {
  id: string;
  nome: string;
  turma: string;
  /** Vencimento da próxima cobrança em aberto ("2026-12-10"), ou null */
  vencimento: string | null;
  situacao: SituacaoAluno;
};

/** Lista para a tabela de alunos do painel. */
export async function listarAlunosDaEscola(
  escolaId: string,
  status: StatusAluno = 'ATIVO',
): Promise<LinhaAluno[]> {
  const alunos = await alunosRepository.listarAlunosComCobrancasEmAberto(escolaId, status);
  const hoje = hojeIso();

  return alunos.map((aluno) => {
    const matricula = aluno.matriculas[0];
    const cobrancas = aluno.cobrancas.map((c) => ({
      status: c.status,
      vencimento: dataDoBancoParaIso(c.vencimento),
    }));

    let turma = matricula?.turma.nome ?? 'Sem matrícula';
    if (matricula?.status === 'TRANCADA') turma += ' (trancada)';

    return {
      id: aluno.id,
      nome: aluno.nome,
      turma,
      vencimento: cobrancas[0]?.vencimento ?? null,
      situacao: situacaoDoAluno(cobrancas, hoje),
    };
  });
}

/** Alunos que a pessoa logada pode ver no portal: ela mesma e/ou os filhos. */
export async function listarAlunosDoUsuario(escolaId: string, usuarioId: string) {
  const alunos = await alunosRepository.listarAlunosDoUsuario(escolaId, usuarioId);
  return alunos.map((aluno) => ({
    id: aluno.id,
    nome: aluno.nome,
    turmaIds: aluno.matriculas.map((m) => m.turmaId),
  }));
}

export class ErroAluno extends Error {}

/** Acesso ao portal criado no cadastro. senhaProvisoria vazia = a pessoa já tinha conta. */
export type AcessoCriado = { quem: string; email: string; senhaProvisoria: string | null };

/**
 * Cadastra aluno e responsável no mesmo formulário, numa transação só.
 * Quem tem e-mail ganha acesso ao portal (com senha provisória, se ainda não tinha conta).
 */
export async function cadastrarAluno(escolaId: string, dados: NovoAluno) {
  const hoje = hojeIso();
  if (dados.dataNascimento && dados.dataNascimento > hoje) {
    throw new ErroAluno('A data de nascimento não pode ser no futuro.');
  }
  const menor = dados.dataNascimento ? calcularIdade(dados.dataNascimento, hoje) < 18 : false;
  if (menor && dados.responsavelModo === 'NENHUM') {
    throw new ErroAluno('Aluno menor de idade precisa de um responsável.');
  }

  if (dados.responsavelModo === 'EXISTENTE') {
    // O responsável escolhido precisa ser desta escola
    const existe = await alunosRepository.buscarResponsavel(escolaId, dados.responsavelId ?? '');
    if (!existe) throw new ErroAluno('Responsável não encontrado.');
  }

  return emTransacao(async (tx) => {
    const acessos: AcessoCriado[] = [];
    let responsavelId: string | null = null;

    if (dados.responsavelModo === 'EXISTENTE') responsavelId = dados.responsavelId;

    if (dados.responsavelModo === 'NOVO') {
      let usuarioId: string | null = null;
      if (dados.responsavelEmail) {
        const login = await usuariosService.criarOuReaproveitarLogin(
          { nome: dados.responsavelNome ?? '', email: dados.responsavelEmail },
          tx,
        );
        await usuariosService.vincular(escolaId, login.usuarioId, 'RESPONSAVEL', tx);
        usuarioId = login.usuarioId;
        acessos.push({
          quem: `Responsável (${dados.responsavelNome})`,
          email: dados.responsavelEmail,
          senhaProvisoria: login.senhaProvisoria,
        });
      }
      const responsavel = await alunosRepository.criarResponsavel(
        {
          escolaId,
          usuarioId,
          nome: dados.responsavelNome ?? '',
          cpf: dados.responsavelCpf,
          email: dados.responsavelEmail,
          telefone: dados.responsavelTelefone,
        },
        tx,
      );
      responsavelId = responsavel.id;
    }

    let usuarioDoAluno: string | null = null;
    if (dados.email) {
      const login = await usuariosService.criarOuReaproveitarLogin(
        { nome: dados.nome, email: dados.email },
        tx,
      );
      await usuariosService.vincular(escolaId, login.usuarioId, 'ALUNO', tx);
      usuarioDoAluno = login.usuarioId;
      // Se o aluno usa o mesmo e-mail do responsável, é o mesmo acesso: não repete
      if (!acessos.some((a) => a.email === dados.email)) {
        acessos.push({
          quem: `Aluno (${dados.nome})`,
          email: dados.email,
          senhaProvisoria: login.senhaProvisoria,
        });
      }
    }

    const aluno = await alunosRepository.criarAluno(
      {
        escolaId,
        usuarioId: usuarioDoAluno,
        responsavelId,
        nome: dados.nome,
        dataNascimento: dados.dataNascimento ? isoParaDataDoBanco(dados.dataNascimento) : null,
        cpf: dados.cpf,
        email: dados.email,
        telefone: dados.telefone,
        observacoesSaude: dados.observacoesSaude,
      },
      tx,
    );

    return { alunoId: aluno.id, acessos };
  });
}

export async function listarResponsaveis(escolaId: string) {
  const responsaveis = await alunosRepository.listarResponsaveisAtivos(escolaId);
  return responsaveis.map((r) => ({
    id: r.id,
    nome: r.nome,
    filhos: r.alunos.map((a) => a.nome),
  }));
}

export async function buscarAlunoDetalhado(escolaId: string, alunoId: string) {
  const aluno = await alunosRepository.buscarAlunoDetalhado(escolaId, alunoId);
  if (!aluno) return null;
  return {
    id: aluno.id,
    nome: aluno.nome,
    status: aluno.status,
    dataNascimento: aluno.dataNascimento ? dataDoBancoParaIso(aluno.dataNascimento) : null,
    cpf: aluno.cpf,
    email: aluno.email,
    telefone: aluno.telefone,
    observacoesSaude: aluno.observacoesSaude,
    temAcessoPortal: aluno.usuario !== null,
    responsavel: aluno.responsavel
      ? {
          nome: aluno.responsavel.nome,
          cpf: aluno.responsavel.cpf,
          email: aluno.responsavel.email,
          telefone: aluno.responsavel.telefone,
          temAcessoPortal: aluno.responsavel.usuario !== null,
        }
      : null,
    irmaos: (aluno.responsavel?.alunos ?? []).filter((a) => a.id !== aluno.id),
    matriculas: aluno.matriculas.map((m) => ({
      id: m.id,
      turma: m.turma.nome,
      status: m.status,
      dataInicio: dataDoBancoParaIso(m.dataInicio),
    })),
  };
}

export async function atualizarAluno(escolaId: string, alunoId: string, dados: DadosAluno) {
  if (dados.dataNascimento && dados.dataNascimento > hojeIso()) {
    throw new ErroAluno('A data de nascimento não pode ser no futuro.');
  }
  const alterados = await alunosRepository.atualizarAluno(escolaId, alunoId, {
    ...dados,
    dataNascimento: dados.dataNascimento ? isoParaDataDoBanco(dados.dataNascimento) : null,
  });
  if (alterados === 0) throw new ErroAluno('Aluno não encontrado.');
}

/** O cadastro nunca é apagado: só fica inativo. Antes, a matrícula ativa precisa ser encerrada. */
export async function inativarAluno(escolaId: string, alunoId: string) {
  const ativas = await alunosRepository.contarMatriculasAtivas(escolaId, alunoId);
  if (ativas > 0) {
    throw new ErroAluno(
      'Este aluno tem matrícula ativa. Tranque ou cancele a matrícula antes de inativar.',
    );
  }
  const alterados = await alunosRepository.atualizarStatusAluno(escolaId, alunoId, 'INATIVO');
  if (alterados === 0) throw new ErroAluno('Aluno não encontrado.');
}

export async function reativarAluno(escolaId: string, alunoId: string) {
  const alterados = await alunosRepository.atualizarStatusAluno(escolaId, alunoId, 'ATIVO');
  if (alterados === 0) throw new ErroAluno('Aluno não encontrado.');
}

export function buscarAluno(escolaId: string, alunoId: string) {
  return alunosRepository.buscarAluno(escolaId, alunoId);
}

/** Alunos ativos, para escolher em formulários (ex.: nova matrícula). */
export async function listarAlunosAtivosParaEscolha(escolaId: string) {
  const alunos = await alunosRepository.listarAlunos(escolaId);
  return alunos.filter((a) => a.status === 'ATIVO').map((a) => ({ id: a.id, nome: a.nome }));
}
