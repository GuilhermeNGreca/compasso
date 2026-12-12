import { dataDoBancoParaIso, hojeIso } from '@/lib/dayjs';
import { situacaoDoAluno, type SituacaoAluno } from '@/modules/financeiro/situacao';
import * as alunosRepository from './alunos.repository';

export type LinhaAluno = {
  id: string;
  nome: string;
  turma: string;
  /** Vencimento da próxima cobrança em aberto ("2026-12-10"), ou null */
  vencimento: string | null;
  situacao: SituacaoAluno;
};

/** Lista para a tabela de alunos do painel. */
export async function listarAlunosDaEscola(escolaId: string): Promise<LinhaAluno[]> {
  const alunos = await alunosRepository.listarAlunosComCobrancasEmAberto(escolaId);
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
