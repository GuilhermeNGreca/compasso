/**
 * Endereço público do sistema (ex.: https://compasso.vercel.app).
 * Ordem: o que estiver no .env; senão, o endereço que a Vercel informa sozinha;
 * senão, o do computador.
 */
export function enderecoDoSistema() {
  if (process.env.NEXT_PUBLIC_APP_URL) return process.env.NEXT_PUBLIC_APP_URL;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  return 'http://localhost:3000';
}
