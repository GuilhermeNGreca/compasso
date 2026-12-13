import type { TipoProfessor } from '@/generated/prisma/client';
import { emTransacao } from '@/lib/transacao';
import * as escolasService from '@/modules/escolas/escolas.service';
import * as usuariosService from '@/modules/usuarios/usuarios.service';
import * as professoresRepository from './professores.repository';
import type { NovoProfessor } from './professores.schemas';

export class ErroProfessor extends Error {}

export function buscarProfessorDoUsuario(escolaId: string, usuarioId: string) {
  return professoresRepository.buscarProfessorDoUsuario(escolaId, usuarioId);
}

export function buscarProfessor(escolaId: string, professorId: string) {
  return professoresRepository.buscarProfessor(escolaId, professorId);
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
    carteiraAsaas: p.carteiraAsaas,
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

  return emTransacao(async (tx) => {
    const { usuarioId, senhaProvisoria } = await usuariosService.criarOuReaproveitarLogin(
      { nome: dados.nome, email: dados.email },
      tx,
    );
    await usuariosService.vincular(escolaId, usuarioId, 'PROFESSOR', tx);
    const professor = await professoresRepository.criarProfessor(
      {
        escolaId,
        usuarioId,
        nome: dados.nome,
        telefone: dados.telefone,
        tipo: dados.tipo,
        percentualProfessor: percentualPorTipo(dados.tipo, dados.percentualProfessor),
      },
      tx,
    );
    if (dados.tipo === 'INDEPENDENTE') {
      await escolasService.garantirRegrasDoIndependente(escolaId, professor.id, tx);
    }
    return { senhaProvisoria };
  });
}

export async function alterarTipoEPercentual(
  escolaId: string,
  professorId: string,
  tipo: TipoProfessor,
  percentual: number,
  carteiraAsaas: string | null = null,
) {
  const professor = await professoresRepository.buscarProfessor(escolaId, professorId);
  if (!professor) throw new ErroProfessor('Professor não encontrado.');

  const viraIndependente = tipo === 'INDEPENDENTE' && professor.tipo !== 'INDEPENDENTE';
  if (viraIndependente && professor.ativo) await garantirVagaDeIndependente(escolaId);

  await emTransacao(async (tx) => {
    await professoresRepository.atualizarTipoEPercentual(
      escolaId,
      professorId,
      {
        tipo,
        percentualProfessor: percentualPorTipo(tipo, percentual),
        // Contratado não recebe repasse: a carteira só vale para independente
        carteiraAsaas: tipo === 'INDEPENDENTE' ? carteiraAsaas : null,
      },
      tx,
    );
    // Ao virar independente, ganha regras próprias (multa, juros, reposição)
    if (tipo === 'INDEPENDENTE') {
      await escolasService.garantirRegrasDoIndependente(escolaId, professorId, tx);
    }
  });
}

export async function resumoIndependentes(escolaId: string) {
  const escola = await escolasService.buscarEscola(escolaId);
  const usados = await professoresRepository.contarIndependentesAtivos(escolaId);
  return { usados, limite: escola?.limiteIndependentes ?? 0 };
}
