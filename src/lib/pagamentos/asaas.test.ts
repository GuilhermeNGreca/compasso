import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { provedorAsaas } from './asaas';
import { ErroDoProvedor } from './provedor';

type Chamada = { url: string; metodo: string; corpo: unknown; chave: string | null };

/** Troca o fetch por respostas prontas, na ordem, e anota o que foi enviado. */
function simularAsaas(respostas: { status?: number; json: unknown }[]) {
  const chamadas: Chamada[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit) => {
      const headers = new Headers(init.headers);
      chamadas.push({
        url,
        metodo: init.method ?? 'GET',
        corpo: init.body ? JSON.parse(String(init.body)) : null,
        chave: headers.get('access_token'),
      });
      const r = respostas.shift() ?? { json: {} };
      return new Response(JSON.stringify(r.json), { status: r.status ?? 200 });
    }),
  );
  return chamadas;
}

const dados = {
  cobrancaId: 'cob-1',
  descricao: 'Mensalidade de dezembro',
  valorCentavos: 18050,
  vencimento: '2099-01-10',
  pagador: { nome: 'Patrícia', email: 'p@exemplo.com', cpf: '529.982.247-25' },
  split: null,
};

describe('provedor Asaas', () => {
  beforeEach(() => vi.stubEnv('ASAAS_API_KEY', 'chave-de-teste'));
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('cria o cliente (quando não existe) e a cobrança no sandbox', async () => {
    const chamadas = simularAsaas([
      { json: { data: [] } },
      { json: { id: 'cus_1' } },
      { json: { id: 'pay_1', invoiceUrl: 'https://sandbox.asaas.com/i/pay_1' } },
    ]);
    const r = await provedorAsaas.criarCobranca(dados);
    expect(r).toEqual({ idExterno: 'pay_1', linkPagamento: 'https://sandbox.asaas.com/i/pay_1' });
    expect(chamadas[0]?.url).toBe('https://api-sandbox.asaas.com/v3/customers?cpfCnpj=52998224725');
    expect(chamadas[0]?.chave).toBe('chave-de-teste');
    expect(chamadas[2]?.corpo).toMatchObject({
      customer: 'cus_1',
      value: 180.5,
      dueDate: '2099-01-10',
      externalReference: 'cob-1',
    });
  });

  it('reaproveita o cliente com o mesmo CPF', async () => {
    const chamadas = simularAsaas([
      { json: { data: [{ id: 'cus_9' }] } },
      { json: { id: 'pay_2', invoiceUrl: 'https://x/pay_2' } },
    ]);
    await provedorAsaas.criarCobranca(dados);
    expect(chamadas).toHaveLength(2);
    expect(chamadas[1]?.corpo).toMatchObject({ customer: 'cus_9' });
  });

  it('cobrança atrasada vence hoje (o Asaas não aceita data no passado)', async () => {
    const chamadas = simularAsaas([
      { json: { data: [{ id: 'cus_9' }] } },
      { json: { id: 'pay_3', invoiceUrl: 'https://x/pay_3' } },
    ]);
    await provedorAsaas.criarCobranca({ ...dados, vencimento: '2020-01-10' });
    const corpo = chamadas[1]?.corpo as { dueDate: string };
    expect(corpo.dueDate > '2020-01-10').toBe(true);
  });

  it('com carteira do independente, repassa a parte dele em valor fixo', async () => {
    const chamadas = simularAsaas([
      { json: { data: [{ id: 'cus_9' }] } },
      { json: { id: 'pay_4', invoiceUrl: 'https://x/pay_4' } },
    ]);
    await provedorAsaas.criarCobranca({
      ...dados,
      split: { carteira: 'carteira-da-bianca', valorProfessorCentavos: 14440 },
    });
    expect(chamadas[1]?.corpo).toMatchObject({
      split: [{ walletId: 'carteira-da-bianca', fixedValue: 144.4 }],
    });
  });

  it('sem split, a cobrança vai sem repasse', async () => {
    const chamadas = simularAsaas([
      { json: { data: [{ id: 'cus_9' }] } },
      { json: { id: 'pay_5', invoiceUrl: 'https://x/pay_5' } },
    ]);
    await provedorAsaas.criarCobranca(dados);
    expect(chamadas[1]?.corpo).not.toHaveProperty('split');
  });

  it('sem CPF de quem paga, explica o que falta', async () => {
    simularAsaas([]);
    await expect(
      provedorAsaas.criarCobranca({ ...dados, pagador: { ...dados.pagador, cpf: null } }),
    ).rejects.toThrow(/CPF de quem paga/);
  });

  it('recusa do Asaas vira mensagem legível', async () => {
    simularAsaas([
      { json: { data: [{ id: 'cus_9' }] } },
      { status: 400, json: { errors: [{ description: 'Valor mínimo é R$ 5,00.' }] } },
    ]);
    await expect(provedorAsaas.criarCobranca(dados)).rejects.toThrow(
      new ErroDoProvedor('O Asaas recusou a cobrança. Valor mínimo é R$ 5,00.'),
    );
  });

  it('sem chave de API, não chama o Asaas', async () => {
    vi.stubEnv('ASAAS_API_KEY', '');
    const chamadas = simularAsaas([]);
    await expect(provedorAsaas.criarCobranca(dados)).rejects.toThrow(/falta configurar/);
    expect(chamadas).toHaveLength(0);
  });
});

describe('aviso de pagamento do Asaas', () => {
  const aviso = {
    id: 'evt_1',
    event: 'PAYMENT_RECEIVED',
    payment: { id: 'pay_1', value: 180.5, billingType: 'PIX', paymentDate: '2026-12-13' },
  };

  it('pagamento recebido vira baixa', () => {
    expect(provedorAsaas.lerAviso(aviso)).toEqual({
      idDoAviso: 'evt_1',
      idExterno: 'pay_1',
      valorPagoCentavos: 18050,
      pagoEm: new Date('2026-12-13T15:00:00.000Z'),
      metodo: 'PIX',
    });
  });

  it('cartão confirmado também vale', () => {
    const r = provedorAsaas.lerAviso({
      ...aviso,
      event: 'PAYMENT_CONFIRMED',
      payment: { ...aviso.payment, billingType: 'CREDIT_CARD' },
    });
    expect(r?.metodo).toBe('CARTAO');
  });

  it('outros avisos são ignorados', () => {
    expect(provedorAsaas.lerAviso({ ...aviso, event: 'PAYMENT_CREATED' })).toBeNull();
    expect(provedorAsaas.lerAviso({ oi: 1 })).toBeNull();
  });
});
