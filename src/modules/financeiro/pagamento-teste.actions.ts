'use server';

import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { erro, sucesso, type EstadoAcao } from '@/lib/acoes';
import { usandoProvedorFake } from '@/lib/pagamentos';
import type { AvisoFake } from '@/lib/pagamentos/fake';
import {
  buscarCobrancaParaPagamentoDeTeste,
  processarAvisoDePagamento,
} from './financeiro.service';

/**
 * Só existe com o provedor fake: faz o papel do provedor e entrega um aviso de
 * "pagamento confirmado", tratado pelo mesmo caminho do webhook (idempotente).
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
  if ((await processarAvisoDePagamento(aviso)) !== 'processado') {
    return erro('O aviso de pagamento não foi aceito.');
  }
  return sucesso('Pagamento confirmado.');
}
