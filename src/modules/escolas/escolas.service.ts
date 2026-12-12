import { hashPassword } from 'better-auth/crypto';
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

export async function cadastrarEscola(dados: CadastroEscola) {
  const email = dados.email.toLowerCase();
  if (await usuariosService.emailJaCadastrado(email)) {
    throw new ErroCadastro(
      'Já existe uma conta com este e-mail. Entre com ela ou use outro e-mail.',
    );
  }

  return escolasRepository.criarEscolaComDono({
    nomeEscola: dados.nomeEscola,
    slug: await gerarSlugLivre(dados.nomeEscola),
    nomeDono: dados.nomeDono,
    email,
    senhaCriptografada: await hashPassword(dados.senha),
  });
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
