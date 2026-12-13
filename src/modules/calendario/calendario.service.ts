import { dataDoBancoParaIso, isoParaDataDoBanco } from '@/lib/dayjs';
import type { Db } from '@/lib/transacao';
import * as calendarioRepository from './calendario.repository';
import type { DadosDiaSemAula } from './calendario.schemas';

export class ErroCalendario extends Error {}

/** Dias sem aula de `desde` em diante, com quantos créditos de reposição cada um deu. */
export async function listarDiasSemAula(escolaId: string, desde: string) {
  const dias = await calendarioRepository.listarDiasSemAula(escolaId, isoParaDataDoBanco(desde));
  return dias.map((d) => ({
    id: d.id,
    data: dataDoBancoParaIso(d.data),
    tipo: d.tipo,
    descricao: d.descricao,
    creditos: d._count.reposicoes,
  }));
}

/** Datas sem aula entre duas datas (inclusive), para pular na chamada e nas reposições. */
export async function datasSemAulaEntre(escolaId: string, inicio: string, fim: string) {
  const dias = await calendarioRepository.listarDatasSemAulaEntre(
    escolaId,
    isoParaDataDoBanco(inicio),
    isoParaDataDoBanco(fim),
  );
  return new Set(dias.map((d) => dataDoBancoParaIso(d.data)));
}

export async function buscarDiaSemAula(escolaId: string, id: string) {
  const dia = await calendarioRepository.buscarDiaSemAula(escolaId, id);
  return dia ? { id: dia.id, data: dataDoBancoParaIso(dia.data) } : null;
}

export async function criarDiaSemAula(escolaId: string, dados: DadosDiaSemAula, db?: Db) {
  const data = isoParaDataDoBanco(dados.data);
  if (await calendarioRepository.buscarDiaSemAulaAtivoNaData(escolaId, data)) {
    throw new ErroCalendario('Esse dia já está no calendário.');
  }
  const dia = await calendarioRepository.criarDiaSemAula(
    { escolaId, data, tipo: dados.tipo, descricao: dados.descricao },
    db,
  );
  return { id: dia.id, data: dados.data };
}

export async function retirarDiaSemAula(escolaId: string, id: string, db?: Db) {
  await calendarioRepository.arquivarDiaSemAula(escolaId, id, db);
}
