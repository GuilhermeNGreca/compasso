import { prisma } from '@/lib/prisma';

// Repository: só lê e grava no banco.

export function buscarEscola(escolaId: string) {
  return prisma.escola.findUnique({ where: { id: escolaId } });
}

export async function slugEmUso(slug: string) {
  const escola = await prisma.escola.findUnique({ where: { slug }, select: { id: true } });
  return escola !== null;
}

/**
 * Cria, numa única transação: a pessoa (com a senha), a escola, o vínculo de DONO
 * e as regras padrão. Se qualquer parte falhar, nada é gravado.
 */
export function criarEscolaComDono(dados: {
  nomeEscola: string;
  slug: string;
  nomeDono: string;
  email: string;
  senhaCriptografada: string;
}) {
  return prisma.$transaction(async (tx) => {
    const usuario = await tx.usuario.create({
      data: { nome: dados.nomeDono, email: dados.email },
    });
    // Conta de e-mail e senha no formato do Better Auth
    await tx.conta.create({
      data: {
        usuarioId: usuario.id,
        accountId: usuario.id,
        providerId: 'credential',
        password: dados.senhaCriptografada,
      },
    });
    const escola = await tx.escola.create({
      data: { nome: dados.nomeEscola, slug: dados.slug, email: dados.email },
    });
    await tx.vinculo.create({
      data: { escolaId: escola.id, usuarioId: usuario.id, papel: 'DONO' },
    });
    await tx.regras.create({ data: { escolaId: escola.id } });
    return { usuario, escola };
  });
}

export async function atualizarDadosEscola(
  escolaId: string,
  dados: {
    nome: string;
    telefone: string | null;
    email: string | null;
    cidade: string | null;
    uf: string | null;
  },
) {
  await prisma.escola.update({ where: { id: escolaId }, data: dados });
}

/** Regras da própria escola (professorDonoId vazio). */
export function buscarRegrasDaEscola(escolaId: string) {
  return prisma.regras.findFirst({ where: { escolaId, professorDonoId: null } });
}

export async function atualizarRegrasDaEscola(
  escolaId: string,
  dados: {
    multaAtiva: boolean;
    multaPercentual: number;
    jurosAtivo: boolean;
    jurosPercentualMes: number;
    reposicaoPrazoDias: number;
    reposicaoLimiteMes: number;
    reposicaoEmDiaSemAula: boolean;
  },
) {
  await prisma.regras.updateMany({ where: { escolaId, professorDonoId: null }, data: dados });
}
