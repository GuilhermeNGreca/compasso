import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { listarIdsDasEscolasAtivas } from '@/modules/escolas/escolas.service';
import { rotinaDiariaDeCobrancas } from '@/modules/financeiro/financeiro.service';
import { expirarVencidas } from '@/modules/reposicoes/reposicoes.service';

/** Confere o "Authorization: Bearer <CRON_SECRET>" que a Vercel envia nas tarefas agendadas. */
function autorizado(cabecalho: string | null) {
  const segredo = process.env.CRON_SECRET;
  if (!segredo || !cabecalho) return false;
  const a = Buffer.from(cabecalho);
  const b = Buffer.from(`Bearer ${segredo}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Tarefa diária: gera as mensalidades do mês (sem duplicar), marca as atrasadas
 * e expira os créditos de reposição vencidos.
 */
export async function GET(request: Request) {
  if (!autorizado(request.headers.get('authorization'))) {
    return NextResponse.json({ erro: 'Não autorizado.' }, { status: 401 });
  }
  const cobrancas = await rotinaDiariaDeCobrancas();
  let reposicoesExpiradas = 0;
  for (const escolaId of await listarIdsDasEscolasAtivas()) {
    reposicoesExpiradas += await expirarVencidas(escolaId);
  }
  return NextResponse.json({ ...cobrancas, reposicoesExpiradas });
}
