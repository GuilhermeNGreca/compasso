import { emTransacao, type Db } from '@/lib/transacao';
import * as usuariosService from '@/modules/usuarios/usuarios.service';
import * as escolasRepository from './escolas.repository';
import type { CadastroEscola, DadosEscola, DadosRegras } from './escolas.schemas';

export class ErroCadastro extends Error {}

/** "Escola Ginga!" → "escola-ginga" */
export function gerarSlug(nome: string): string {
  return nome
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function gerarSlugLivre(nome: string): Promise<string> {
  const base = gerarSlug(nome) || 'escola';
  let slug = base;
  let numero = 2;
  while (await escolasRepository.slugEmUso(slug)) {
    slug = `${base}-${numero}`;
    numero += 1;
  }
  return slug;
}

/**
 * Cadastro da escola, numa transação só: a pessoa (com a senha dela), a escola,
 * o vínculo de DONO e as regras padrão. Se algo falhar, nada é gravado.
 */
export async function cadastrarEscola(dados: CadastroEscola) {
  const email = dados.email.toLowerCase();
  if (await usuariosService.emailJaCadastrado(email)) {
    throw new ErroCadastro(
      'Já existe uma conta com este e-mail. Entre com ela ou use outro e-mail.',
    );
  }
  const slug = await gerarSlugLivre(dados.nomeEscola);

  return emTransacao(async (tx) => {
    const usuario = await usuariosService.criarLoginComSenha(
      { nome: dados.nomeDono, email, senha: dados.senha },
      tx,
    );
    const escola = await escolasRepository.criarEscola({ nome: dados.nomeEscola, slug, email }, tx);
    await usuariosService.vincular(escola.id, usuario.id, 'DONO', tx);
    await escolasRepository.criarRegras(escola.id, null, tx);
    return { usuario, escola };
  });
}

/** Garante que o professor independente tem as próprias regras (multa, juros, reposição). */
export async function garantirRegrasDoIndependente(escolaId: string, professorId: string, db?: Db) {
  const regras = await escolasRepository.buscarRegrasDoIndependente(escolaId, professorId, db);
  if (!regras) await escolasRepository.criarRegras(escolaId, professorId, db);
}

export function buscarEscola(escolaId: string) {
  return escolasRepository.buscarEscola(escolaId);
}

export function atualizarDadosEscola(escolaId: string, dados: DadosEscola) {
  return escolasRepository.atualizarDadosEscola(escolaId, dados);
}

export function buscarRegrasDaEscola(escolaId: string) {
  return escolasRepository.buscarRegrasDaEscola(escolaId);
}

/** Multa e juros desligados ficam com 0%, para não sobrar valor antigo escondido. */
export function atualizarRegrasDaEscola(escolaId: string, dados: DadosRegras) {
  return escolasRepository.atualizarRegrasDaEscola(escolaId, {
    ...dados,
    multaPercentual: dados.multaAtiva ? dados.multaPercentual : 0,
    jurosPercentualMes: dados.jurosAtivo ? dados.jurosPercentualMes : 0,
  });
}

/** Escolas ativas (para as tarefas agendadas, que passam por todas). */
export async function listarIdsDasEscolasAtivas() {
  const escolas = await escolasRepository.listarIdsDasEscolasAtivas();
  return escolas.map((e) => e.id);
}

/**
 * Regras de multa e juros de quem é o dono do dinheiro: a escola ou o professor
 * independente. Contratado não tem regras próprias (segue a escola).
 */
export async function buscarRegrasDoDono(escolaId: string, professorDonoId: string | null) {
  if (professorDonoId) {
    const doIndependente = await escolasRepository.buscarRegrasDoIndependente(
      escolaId,
      professorDonoId,
    );
    if (doIndependente) return doIndependente;
  }
  return escolasRepository.buscarRegrasDaEscola(escolaId);
}

/** Regras próprias do independente (multa, juros e reposição das turmas dele). */
export async function buscarRegrasDoIndependente(escolaId: string, professorId: string) {
  await garantirRegrasDoIndependente(escolaId, professorId);
  return escolasRepository.buscarRegrasDoIndependente(escolaId, professorId);
}

export async function atualizarRegrasDoIndependente(
  escolaId: string,
  professorId: string,
  dados: DadosRegras,
) {
  await garantirRegrasDoIndependente(escolaId, professorId);
  await escolasRepository.atualizarRegrasDoIndependente(escolaId, professorId, {
    ...dados,
    multaPercentual: dados.multaAtiva ? dados.multaPercentual : 0,
    jurosPercentualMes: dados.jurosAtivo ? dados.jurosPercentualMes : 0,
  });
}
