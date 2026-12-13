import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { rotinaDiariaDeCobrancas } from '@/modules/financeiro/financeiro.service';

/** Confere o "Authorization: Bearer <CRON_SECRET>" que a Vercel envia nas tarefas agendadas. */
function autorizado(cabecalho: string | null) {
  const segredo = process.env.CRON_SECRET;
  if (!segredo || !cabecalho) return false;
  const a = Buffer.from(cabecalho);
  const b = Buffer.from(`Bearer ${segredo}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Tarefa diária: gera as mensalidades do mês (sem duplicar) e marca as atrasadas. */
export async function GET(request: Request) {
  if (!autorizado(request.headers.get('authorization'))) {
    return NextResponse.json({ erro: 'Não autorizado.' }, { status: 401 });
  }
  return NextResponse.json(await rotinaDiariaDeCobrancas());
}
