import { hashPassword } from 'better-auth/crypto';
import type { TipoProfessor } from '@/generated/prisma/client';
import * as escolasService from '@/modules/escolas/escolas.service';
import { gerarSenhaProvisoria } from '@/modules/usuarios/senha-provisoria';
import * as usuariosService from '@/modules/usuarios/usuarios.service';
import * as professoresRepository from './professores.repository';
import type { NovoProfessor } from './professores.schemas';

export class ErroProfessor extends Error {}

export function buscarProfessorDoUsuario(escolaId: string, usuarioId: string) {
  return professoresRepository.buscarProfessorDoUsuario(escolaId, usuarioId);
}

export async function listarProfessores(escolaId: string) {
  const professores = await professoresRepository.listarProfessores(escolaId);
  return professores.map((p) => ({
    id: p.id,
    nome: p.nome,
    email: p.usuario.email,
    telefone: p.telefone,
    tipo: p.tipo,
    percentualProfessor: p.percentualProfessor,
    ativo: p.ativo,
  }));
}

/** Contratado não tem split: o percentual dele é sempre 0. */
function percentualPorTipo(tipo: TipoProfessor, percentual: number) {
  return tipo === 'INDEPENDENTE' ? percentual : 0;
}

/** Confere se ainda cabe mais um independente no plano da escola. */
async function garantirVagaDeIndependente(escolaId: string) {
  const escola = await escolasService.buscarEscola(escolaId);
  const usados = await professoresRepository.contarIndependentesAtivos(escolaId);
  const limite = escola?.limiteIndependentes ?? 0;
  if (usados >= limite) {
    throw new ErroProfessor(
      `O plano da escola permite ${limite} professor(es) independente(s), e todos já estão em uso.`,
    );
  }
}

/**
 * Cadastra um professor. Se o e-mail ainda não tem conta, cria uma com senha provisória
 * e devolve essa senha (para a escola repassar). Se já tem conta, só liga a pessoa à escola.
 */
export async function cadastrarProfessor(escolaId: string, dados: NovoProfessor) {
  if (dados.tipo === 'INDEPENDENTE') await garantirVagaDeIndependente(escolaId);

  const existente = await usuariosService.buscarUsuarioPorEmail(dados.email);
  if (existente) {
    const jaProfessor = await professoresRepository.buscarProfessorDoUsuario(
      escolaId,
      existente.id,
    );
    if (jaProfessor) throw new ErroProfessor('Esta pessoa já é professora desta escola.');
  }

  const senhaProvisoria = existente ? null : gerarSenhaProvisoria();

  await professoresRepository.criarProfessor({
    escolaId,
    usuarioExistenteId: existente?.id ?? null,
    novoUsuario: senhaProvisoria
      ? {
          nome: dados.nome,
          email: dados.email,
          senhaCriptografada: await hashPassword(senhaProvisoria),
        }
      : null,
    nome: dados.nome,
    telefone: dados.telefone,
    tipo: dados.tipo,
    percentualProfessor: percentualPorTipo(dados.tipo, dados.percentualProfessor),
  });

  return { senhaProvisoria };
}

export async function alterarTipoEPercentual(
  escolaId: string,
  professorId: string,
  tipo: TipoProfessor,
  percentual: number,
) {
  const professor = await professoresRepository.buscarProfessor(escolaId, professorId);
  if (!professor) throw new ErroProfessor('Professor não encontrado.');

  const viraIndependente = tipo === 'INDEPENDENTE' && professor.tipo !== 'INDEPENDENTE';
  if (viraIndependente && professor.ativo) await garantirVagaDeIndependente(escolaId);

  await professoresRepository.atualizarTipoEPercentual(escolaId, professorId, {
    tipo,
    percentualProfessor: percentualPorTipo(tipo, percentual),
  });
}

export async function resumoIndependentes(escolaId: string) {
  const escola = await escolasService.buscarEscola(escolaId);
  const usados = await professoresRepository.contarIndependentesAtivos(escolaId);
  return { usados, limite: escola?.limiteIndependentes ?? 0 };
}
