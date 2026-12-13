'use server';

import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { erro, sucesso, type EstadoAcao } from '@/lib/acoes';
import { usandoProvedorFake } from '@/lib/pagamentos';
import type { AvisoFake } from '@/lib/pagamentos/fake';
import { buscarCobrancaParaPagamentoDeTeste } from './financeiro.service';

/**
 * Só existe com o provedor fake: faz o papel do provedor e envia um aviso de
 * "pagamento confirmado" para o nosso webhook, com o token secreto, pela internet
 * (assim o caminho testado é o mesmo de um provedor real).
 */
export async function simularPagamento(_estado: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  if (!usandoProvedorFake()) return erro('Pagamento de teste indisponível.');

  const idExterno = z.string().startsWith('fake_').safeParse(dados.get('idExterno'));
  const metodo = z.enum(['PIX', 'BOLETO', 'CARTAO']).safeParse(dados.get('metodo'));
  if (!idExterno.success || !metodo.success) return erro('Dados inválidos.');

  const cobranca = await buscarCobrancaParaPagamentoDeTeste(idExterno.data);
  if (!cobranca) return erro('Cobrança não encontrada.');
  if (cobranca.paga) return erro('Esta cobrança já foi paga.');

  const aviso: AvisoFake = {
    id: `aviso_${randomUUID()}`,
    evento: 'PAGAMENTO_CONFIRMADO',
    cobranca: {
      idExterno: idExterno.data,
      valorPagoCentavos: cobranca.valorCentavos,
      pagoEm: new Date().toISOString(),
      metodo: metodo.data,
    },
  };
  const endereco = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
  const resposta = await fetch(`${endereco}/api/webhooks/pagamentos`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-webhook-token': process.env.PAGAMENTOS_WEBHOOK_TOKEN ?? '',
    },
    body: JSON.stringify(aviso),
  });
  if (!resposta.ok) return erro('O webhook recusou o aviso de pagamento.');
  return sucesso('Pagamento confirmado.');
}
