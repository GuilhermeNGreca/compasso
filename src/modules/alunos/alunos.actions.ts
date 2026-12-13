'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { erro, sucesso, type EstadoAcao } from '@/lib/acoes';
import { exigirPapel } from '@/lib/auth/sessao';
import { registrarQueVirouAluno } from '@/modules/leads/leads.service';
import { dadosAlunoSchema, novoAlunoSchema } from './alunos.schemas';
import {
  atualizarAluno,
  cadastrarAluno,
  ErroAluno,
  inativarAluno,
  reativarAluno,
  type AcessoCriado,
} from './alunos.service';

// Só dono e gestor. A escola vem da sessão; o id do aluno é conferido contra ela.

export type EstadoNovoAluno = EstadoAcao & { alunoId: string | null; acessos: AcessoCriado[] };

function texto(dados: FormData, campo: string) {
  return String(dados.get(campo) ?? '');
}

export async function novoAluno(
  _estado: EstadoNovoAluno,
  dados: FormData,
): Promise<EstadoNovoAluno> {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const vazio = { alunoId: null, acessos: [] };

  const validacao = novoAlunoSchema.safeParse({
    nome: texto(dados, 'nome'),
    dataNascimento: texto(dados, 'dataNascimento'),
    email: texto(dados, 'email'),
    cpf: texto(dados, 'cpf'),
    telefone: texto(dados, 'telefone'),
    observacoesSaude: texto(dados, 'observacoesSaude'),
    responsavelModo: texto(dados, 'responsavelModo'),
    responsavelId: texto(dados, 'responsavelId'),
    responsavelNome: texto(dados, 'responsavelNome'),
    responsavelCpf: texto(dados, 'responsavelCpf'),
    responsavelEmail: texto(dados, 'responsavelEmail'),
    responsavelTelefone: texto(dados, 'responsavelTelefone'),
  });
  if (!validacao.success) {
    return { ...erro(validacao.error.issues[0]?.message ?? 'Confira os dados.'), ...vazio };
  }

  try {
    const { alunoId, acessos } = await cadastrarAluno(escola.id, validacao.data);
    // Cadastro vindo dos leads: liga o interessado ao aluno e fecha o funil
    const leadId = z.uuid().safeParse(dados.get('leadId'));
    if (leadId.success) {
      await registrarQueVirouAluno(escola.id, leadId.data, alunoId);
      revalidatePath('/painel/leads');
    }
    revalidatePath('/painel/alunos');
    return { ...sucesso('Aluno cadastrado.'), alunoId, acessos };
  } catch (e) {
    if (e instanceof ErroAluno) return { ...erro(e.message), ...vazio };
    throw e;
  }
}

const idSchema = z.uuid();

export async function salvarDadosAluno(_estado: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const alunoId = idSchema.safeParse(dados.get('alunoId'));
  if (!alunoId.success) return erro('Aluno inválido.');

  const validacao = dadosAlunoSchema.safeParse({
    nome: texto(dados, 'nome'),
    dataNascimento: texto(dados, 'dataNascimento'),
    cpf: texto(dados, 'cpf'),
    telefone: texto(dados, 'telefone'),
    observacoesSaude: texto(dados, 'observacoesSaude'),
  });
  if (!validacao.success) return erro(validacao.error.issues[0]?.message ?? 'Confira os dados.');

  try {
    await atualizarAluno(escola.id, alunoId.data, validacao.data);
  } catch (e) {
    if (e instanceof ErroAluno) return erro(e.message);
    throw e;
  }
  revalidatePath(`/painel/alunos/${alunoId.data}`);
  return sucesso('Dados do aluno salvos.');
}

export async function alterarStatusAluno(
  _estado: EstadoAcao,
  dados: FormData,
): Promise<EstadoAcao> {
  const { escola } = await exigirPapel(['DONO', 'GESTOR']);
  const alunoId = idSchema.safeParse(dados.get('alunoId'));
  if (!alunoId.success) return erro('Aluno inválido.');
  const inativar = dados.get('acao') === 'inativar';

  try {
    if (inativar) await inativarAluno(escola.id, alunoId.data);
    else await reativarAluno(escola.id, alunoId.data);
  } catch (e) {
    if (e instanceof ErroAluno) return erro(e.message);
    throw e;
  }
  revalidatePath('/painel/alunos', 'layout');
  return sucesso(inativar ? 'Aluno inativado.' : 'Aluno reativado.');
}
