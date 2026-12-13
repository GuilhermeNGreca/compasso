import { NextResponse } from 'next/server';
import { tokenDoWebhookConfere } from '@/lib/pagamentos';
import { processarAvisoDePagamento } from '@/modules/financeiro/financeiro.service';

/**
 * Avisos de pagamento do provedor. Só aceita quem envia o token secreto
 * (cabeçalho "x-webhook-token"; o Asaas envia em "asaas-access-token"). Responde 200 também para aviso repetido,
 * para o provedor parar de reenviar.
 */
export async function POST(request: Request) {
  if (
    !tokenDoWebhookConfere(
      request.headers.get('x-webhook-token') ?? request.headers.get('asaas-access-token'),
    )
  ) {
    return NextResponse.json({ erro: 'Token inválido.' }, { status: 401 });
  }

  let corpo: unknown;
  try {
    corpo = await request.json();
  } catch {
    return NextResponse.json({ erro: 'Corpo inválido.' }, { status: 400 });
  }

  const resultado = await processarAvisoDePagamento(corpo);
  return NextResponse.json({ resultado });
}
