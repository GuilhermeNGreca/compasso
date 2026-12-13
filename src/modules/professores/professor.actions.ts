'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { erro, sucesso, type EstadoAcao } from '@/lib/acoes';
import { lerRegras } from '@/modules/escolas/escolas.schemas';
import { atualizarRegrasDoIndependente } from '@/modules/escolas/escolas.service';
import { despesaSchema } from '@/modules/financeiro/financeiro.schemas';
import { lancarDespesaDoIndependente } from '@/modules/financeiro/financeiro.service';
import { planoSchema } from '@/modules/matriculas/matriculas.schemas';
import { atualizarPlano, criarPlano, ErroMatricula } from '@/modules/matriculas/matriculas.service';
import { exigirProfessor } from './acesso';

// Ações do professor independente. O professor vem da sessão: o dono do dinheiro
// de tudo o que ele cria é sempre ele mesmo, nunca um valor enviado pelo formulário.

function texto(dados: FormData, campo: string) {
  return String(dados.get(campo) ?? '');
}

export async function salvarMinhasRegras(
  _estado: EstadoAcao,
  dados: FormData,
): Promise<EstadoAcao> {
  const { escola, professor } = await exigirProfessor({ soIndependente: true });
  const validacao = lerRegras(dados);
  if (!validacao.success) return erro(validacao.error.issues[0]?.message ?? 'Confira os dados.');

  await atualizarRegrasDoIndependente(escola.id, professor.id, validacao.data);
  revalidatePath('/professor/financeiro');
  return sucesso('Regras salvas.');
}

export async function salvarMeuPlano(_estado: EstadoAcao, dados: FormData): Promise<EstadoAcao> {
  const { escola, professor } = await exigirProfessor({ soIndependente: true });
  const validacao = planoSchema.safeParse({
    nome: texto(dados, 'nome'),
    valorCentavos: texto(dados, 'valor'),
    periodicidade: texto(dados, 'periodicidade'),
    professorDonoId: professor.id,
  });
  if (!validacao.success) return erro(validacao.error.issues[0]?.message ?? 'Confira os dados.');

  const planoId = dados.get('planoId');
  try {
    if (planoId) {
      const id = z.uuid().safeParse(planoId);
      if (!id.success) return erro('Plano inválido.');
      // O service recusa mudar o dono: plano de outra pessoa não é alterado
      await atualizarPlano(escola.id, id.data, {
        ...validacao.data,
        ativo: dados.get('ativo') === 'on',
      });
    } else {
      await criarPlano(escola.id, validacao.data);
    }
  } catch (e) {
    if (e instanceof ErroMatricula) return erro(e.message);
    throw e;
  }
  revalidatePath('/professor/financeiro');
  return sucesso(planoId ? 'Plano salvo.' : 'Plano criado.');
}

export async function lancarMinhaDespesa(
  _estado: EstadoAcao,
  dados: FormData,
): Promise<EstadoAcao> {
  const { escola, professor } = await exigirProfessor({ soIndependente: true });
  const validacao = despesaSchema.safeParse({
    descricao: texto(dados, 'descricao'),
    categoria: texto(dados, 'categoria'),
    valorCentavos: texto(dados, 'valor'),
    data: texto(dados, 'data'),
  });
  if (!validacao.success) return erro(validacao.error.issues[0]?.message ?? 'Confira os dados.');

  await lancarDespesaDoIndependente(escola.id, professor.id, validacao.data);
  revalidatePath('/professor/despesas');
  return sucesso('Despesa lançada.');
}
