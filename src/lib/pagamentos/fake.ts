import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import type { ProvedorPagamentos } from './provedor';

/**
 * Provedor de mentira, para o desenvolvimento. Não guarda nada nem cobra ninguém:
 * o link leva a uma página de teste (/pagamento-teste) onde dá para "pagar",
 * e essa página envia o aviso para o nosso webhook, como um provedor real faria.
 */

const avisoSchema = z.object({
  id: z.string().min(1),
  evento: z.string(),
  cobranca: z.object({
    idExterno: z.string().min(1),
    valorPagoCentavos: z.number().int().positive(),
    pagoEm: z.iso.datetime(),
    metodo: z.enum(['PIX', 'BOLETO', 'CARTAO']),
  }),
});

export type AvisoFake = z.infer<typeof avisoSchema>;

export const provedorFake: ProvedorPagamentos = {
  nome: 'fake',

  async criarCobranca() {
    const idExterno = `fake_${randomUUID()}`;
    const endereco = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
    return { idExterno, linkPagamento: `${endereco}/pagamento-teste/${idExterno}` };
  },

  lerAviso(corpo) {
    const aviso = avisoSchema.safeParse(corpo);
    if (!aviso.success || aviso.data.evento !== 'PAGAMENTO_CONFIRMADO') return null;
    return {
      idDoAviso: aviso.data.id,
      idExterno: aviso.data.cobranca.idExterno,
      valorPagoCentavos: aviso.data.cobranca.valorPagoCentavos,
      pagoEm: new Date(aviso.data.cobranca.pagoEm),
      metodo: aviso.data.cobranca.metodo,
    };
  },
};
