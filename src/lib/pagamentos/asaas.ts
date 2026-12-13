import { z } from 'zod';
import { dayjs, FUSO_HORARIO, hojeIso } from '@/lib/dayjs';
import { ErroDoProvedor, type ProvedorPagamentos } from './provedor';

/**
 * Provedor Asaas (https://docs.asaas.com). Usa a chave de API do .env.local.
 * Sem a variável ASAAS_API_URL, fala com o sandbox (ambiente de testes, sem dinheiro de verdade).
 */

const URL_SANDBOX = 'https://api-sandbox.asaas.com/v3';

function configuracao() {
  const chave = process.env.ASAAS_API_KEY;
  if (!chave) throw new ErroDoProvedor('Pagamento online indisponível: falta configurar o Asaas.');
  return { chave, url: process.env.ASAAS_API_URL || URL_SANDBOX };
}

const respostaDeErro = z.object({ errors: z.array(z.object({ description: z.string() })) });

/** Chama a API do Asaas e devolve o JSON. Erro do Asaas vira mensagem legível. */
async function chamar(metodo: 'GET' | 'POST', caminho: string, corpo?: object): Promise<unknown> {
  const { chave, url } = configuracao();
  let resposta: Response;
  try {
    resposta = await fetch(`${url}${caminho}`, {
      method: metodo,
      headers: {
        access_token: chave,
        'Content-Type': 'application/json',
        'User-Agent': 'Compasso',
      },
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
  } catch {
    throw new ErroDoProvedor('Não foi possível falar com o Asaas agora. Tente de novo.');
  }
  const json: unknown = await resposta.json().catch(() => null);
  if (!resposta.ok) {
    const erro = respostaDeErro.safeParse(json);
    const detalhe = erro.success ? erro.data.errors.map((e) => e.description).join(' ') : '';
    throw new ErroDoProvedor(`O Asaas recusou a cobrança. ${detalhe}`.trim());
  }
  return json;
}

const listaDeClientes = z.object({ data: z.array(z.object({ id: z.string() })) });
const cliente = z.object({ id: z.string() });
const cobrancaCriada = z.object({ id: z.string(), invoiceUrl: z.string() });

/** Cliente do Asaas para quem paga: reaproveita pelo CPF, ou cria um novo. */
async function idDoCliente(pagador: { nome: string; email: string | null; cpf: string | null }) {
  const cpf = pagador.cpf?.replace(/\D/g, '');
  if (!cpf) {
    throw new ErroDoProvedor(
      'Para pagar online, a escola precisa cadastrar o CPF de quem paga (responsável ou aluno).',
    );
  }
  const encontrados = listaDeClientes.parse(await chamar('GET', `/customers?cpfCnpj=${cpf}`));
  const existente = encontrados.data[0];
  if (existente) return existente.id;
  const novo = cliente.parse(
    await chamar('POST', '/customers', {
      name: pagador.nome,
      cpfCnpj: cpf,
      email: pagador.email ?? undefined,
      notificationDisabled: true,
    }),
  );
  return novo.id;
}

// Aviso (webhook) do Asaas. Só nos interessam pagamentos confirmados ou recebidos.
const avisoSchema = z.object({
  id: z.string().optional(),
  event: z.string(),
  payment: z.object({
    id: z.string(),
    value: z.number().positive(),
    billingType: z.string(),
    paymentDate: z.string().nullish(),
    clientPaymentDate: z.string().nullish(),
    confirmedDate: z.string().nullish(),
  }),
});

const EVENTOS_DE_PAGAMENTO = ['PAYMENT_RECEIVED', 'PAYMENT_CONFIRMED'];

function metodoDoAsaas(billingType: string) {
  if (billingType === 'PIX') return 'PIX' as const;
  if (billingType === 'BOLETO') return 'BOLETO' as const;
  return 'CARTAO' as const;
}

export const provedorAsaas: ProvedorPagamentos = {
  nome: 'asaas',

  async criarCobranca(dados) {
    const customer = await idDoCliente(dados.pagador);
    // O Asaas não aceita vencimento no passado: cobrança atrasada vence hoje,
    // com o valor do dia (multa e juros já somados por nós).
    const hoje = hojeIso();
    const criada = cobrancaCriada.parse(
      await chamar('POST', '/payments', {
        customer,
        billingType: 'UNDEFINED', // quem paga escolhe: Pix, boleto ou cartão
        value: dados.valorCentavos / 100,
        dueDate: dados.vencimento < hoje ? hoje : dados.vencimento,
        description: dados.descricao,
        externalReference: dados.cobrancaId,
        // Parte do independente vai direto para a carteira dele, em valor fixo
        split:
          dados.split && dados.split.valorProfessorCentavos > 0
            ? [
                {
                  walletId: dados.split.carteira,
                  fixedValue: dados.split.valorProfessorCentavos / 100,
                },
              ]
            : undefined,
      }),
    );
    return { idExterno: criada.id, linkPagamento: criada.invoiceUrl };
  },

  lerAviso(corpo) {
    const aviso = avisoSchema.safeParse(corpo);
    if (!aviso.success || !EVENTOS_DE_PAGAMENTO.includes(aviso.data.event)) return null;
    const { payment } = aviso.data;
    const data =
      payment.clientPaymentDate ?? payment.paymentDate ?? payment.confirmedDate ?? hojeIso();
    return {
      // O mesmo aviso repetido traz o mesmo id. Avisos antigos sem id: evento + cobrança.
      idDoAviso: aviso.data.id ?? `${aviso.data.event}:${payment.id}`,
      idExterno: payment.id,
      valorPagoCentavos: Math.round(payment.value * 100),
      pagoEm: dayjs.tz(`${data.slice(0, 10)} 12:00`, FUSO_HORARIO).toDate(),
      metodo: metodoDoAsaas(payment.billingType),
    };
  },
};
