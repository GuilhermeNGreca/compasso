import { prisma } from '@/lib/prisma';

// Repository: só lê e grava no banco. Toda consulta filtra por escolaId.

export function buscarProfessorDoUsuario(escolaId: string, usuarioId: string) {
  return prisma.professor.findFirst({ where: { escolaId, usuarioId, ativo: true } });
}
