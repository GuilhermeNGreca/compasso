import { Alert } from '@mantine/core';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TelaAcesso } from '@/components/layout/TelaAcesso';
import { usandoProvedorFake } from '@/lib/pagamentos';
import { PagamentoDeTeste } from '@/modules/financeiro/components/PagamentoDeTeste';
import { buscarCobrancaParaPagamentoDeTeste } from '@/modules/financeiro/financeiro.service';

export const metadata: Metadata = { title: 'Pagamento de teste' };

/** Imita a página de pagamento de um provedor. Só existe com o provedor fake. */
export default async function PaginaPagamentoDeTeste(
  props: PageProps<'/pagamento-teste/[idExterno]'>,
) {
  if (!usandoProvedorFake()) notFound();
  const { idExterno } = await props.params;
  const cobranca = await buscarCobrancaParaPagamentoDeTeste(idExterno);
  if (!cobranca) notFound();

  return (
    <TelaAcesso
      titulo="Pagamento"
      descricao="Ambiente de teste: nenhum dinheiro de verdade é cobrado."
      rodape={
        <Alert color="yellow" variant="light" maw={420}>
          Esta página só existe no desenvolvimento. Em produção, o pagamento é feito no Asaas.
        </Alert>
      }
    >
      <PagamentoDeTeste idExterno={idExterno} {...cobranca} />
    </TelaAcesso>
  );
}
