import { timingSafeEqual } from 'node:crypto';
import { provedorFake } from './fake';
import type { ProvedorPagamentos } from './provedor';

export type { AvisoDePagamento, ProvedorPagamentos } from './provedor';

/** O provedor em uso. Por enquanto só existe o fake (o Asaas entra depois). */
export function obterProvedor(): ProvedorPagamentos {
  return provedorFake;
}

/** A página de pagamento de teste só existe com o provedor fake. */
export function usandoProvedorFake() {
  return obterProvedor().nome === 'fake';
}

/** Confere o token secreto do webhook sem vazar pelo tempo de resposta. */
export function tokenDoWebhookConfere(recebido: string | null) {
  const esperado = process.env.PAGAMENTOS_WEBHOOK_TOKEN ?? '';
  if (!esperado || !recebido) return false;
  const a = Buffer.from(recebido);
  const b = Buffer.from(esperado);
  return a.length === b.length && timingSafeEqual(a, b);
}
