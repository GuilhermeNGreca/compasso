import { randomInt } from 'node:crypto';

// Sem letras e números que se confundem (0/O, 1/l/I), para facilitar ditar a senha
const CARACTERES = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** Senha provisória aleatória, trocada pela pessoa no primeiro acesso. */
export function gerarSenhaProvisoria(tamanho = 10): string {
  let senha = '';
  for (let i = 0; i < tamanho; i += 1) {
    senha += CARACTERES[randomInt(CARACTERES.length)];
  }
  return senha;
}
