/** Idade em anos completos numa data de referência (datas no formato "2026-12-12"). */
export function calcularIdade(nascimento: string, hoje: string): number {
  const [anoN, mesN, diaN] = nascimento.split('-').map(Number);
  const [anoH, mesH, diaH] = hoje.split('-').map(Number);
  if (!anoN || !mesN || !diaN || !anoH || !mesH || !diaH) return 0;

  let idade = anoH - anoN;
  const aindaNaoFezAniversario = mesH < mesN || (mesH === mesN && diaH < diaN);
  if (aindaNaoFezAniversario) idade -= 1;
  return idade;
}
