import type { TipoProfessor } from '@/generated/prisma/client';
import { prisma } from '@/lib/prisma';

// Repository: só lê e grava no banco. Toda consulta filtra por escolaId.

export function buscarProfessorDoUsuario(escolaId: string, usuarioId: string) {
  return prisma.professor.findFirst({ where: { escolaId, usuarioId, ativo: true } });
}

export function buscarProfessor(escolaId: string, professorId: string) {
  return prisma.professor.findFirst({ where: { id: professorId, escolaId } });
}

export function listarProfessores(escolaId: string) {
  return prisma.professor.findMany({
    where: { escolaId },
    orderBy: { nome: 'asc' },
    include: { usuario: { select: { email: true } } },
  });
}

export function contarIndependentesAtivos(escolaId: string) {
  return prisma.professor.count({ where: { escolaId, tipo: 'INDEPENDENTE', ativo: true } });
}

/**
 * Cadastra o professor numa transação: (se preciso) a pessoa com senha provisória,
 * o vínculo PROFESSOR, o cadastro de professor e, para independente, as regras próprias.
 */
export function criarProfessor(dados: {
  escolaId: string;
  usuarioExistenteId: string | null;
  novoUsuario: { nome: string; email: string; senhaCriptografada: string } | null;
  nome: string;
  telefone: string | null;
  tipo: TipoProfessor;
  percentualProfessor: number;
}) {
  return prisma.$transaction(async (tx) => {
    let usuarioId = dados.usuarioExistenteId;

    if (dados.novoUsuario) {
      const usuario = await tx.usuario.create({
        data: {
          nome: dados.novoUsuario.nome,
          email: dados.novoUsuario.email,
          precisaTrocarSenha: true,
        },
      });
      await tx.conta.create({
        data: {
          usuarioId: usuario.id,
          accountId: usuario.id,
          providerId: 'credential',
          password: dados.novoUsuario.senhaCriptografada,
        },
      });
      usuarioId = usuario.id;
    }
    if (!usuarioId) throw new Error('Professor sem usuário.');

    // Se já existiu um vínculo de professor (inativo), reativa em vez de duplicar
    await tx.vinculo.upsert({
      where: {
        escolaId_usuarioId_papel: { escolaId: dados.escolaId, usuarioId, papel: 'PROFESSOR' },
      },
      update: { ativo: true },
      create: { escolaId: dados.escolaId, usuarioId, papel: 'PROFESSOR' },
    });

    const professor = await tx.professor.create({
      data: {
        escolaId: dados.escolaId,
        usuarioId,
        nome: dados.nome,
        telefone: dados.telefone,
        tipo: dados.tipo,
        percentualProfessor: dados.percentualProfessor,
      },
    });

    if (dados.tipo === 'INDEPENDENTE') {
      await tx.regras.create({ data: { escolaId: dados.escolaId, professorDonoId: professor.id } });
    }
    return professor;
  });
}

/** Muda tipo e % do split. Ao virar independente, cria as regras próprias se ainda não existirem. */
export function atualizarTipoEPercentual(
  escolaId: string,
  professorId: string,
  dados: { tipo: TipoProfessor; percentualProfessor: number },
) {
  return prisma.$transaction(async (tx) => {
    await tx.professor.updateMany({ where: { id: professorId, escolaId }, data: dados });

    if (dados.tipo === 'INDEPENDENTE') {
      const regras = await tx.regras.findFirst({
        where: { escolaId, professorDonoId: professorId },
      });
      if (!regras) await tx.regras.create({ data: { escolaId, professorDonoId: professorId } });
    }
  });
}
