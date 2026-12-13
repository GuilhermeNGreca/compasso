'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { erro, type EstadoAcao } from '@/lib/acoes';
import { exigirPapel } from '@/lib/auth/sessao';
import { listarAlunosDoUsuario } from '@/modules/alunos/alunos.service';
import { ErroFinanceiro, obterLinkDePagamentoDoPortal } from './financeiro.service';

/** Botão "Pagar" do portal: confere de quem é a mensalidade e leva à página de pagamento. */
export async function pagarMensalidade(_estado: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { usuario, escola } = await exigirPapel(['ALUNO', 'RESPONSAVEL']);
  const id = z.uuid().safeParse(dados.get('cobrancaId'));
  if (!id.success) return erro('Mensalidade inválida.');

  // Os alunos vêm da sessão: a pessoa só paga as próprias mensalidades ou as dos filhos
  const alunos = await listarAlunosDoUsuario(escola.id, usuario.id);
  let link: string;
  try {
    link = await obterLinkDePagamentoDoPortal(
      escola.id,
      alunos.map((a) => a.id),
      id.data,
    );
  } catch (e) {
    if (e instanceof ErroFinanceiro) return erro(e.message);
    throw e;
  }
  redirect(link);
}
