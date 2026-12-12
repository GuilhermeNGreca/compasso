/** Resultado padrão das Server Actions de formulário: mensagem de erro ou de sucesso. */
export type EstadoAcao = { erro: string | null; sucesso: string | null };

export const ESTADO_INICIAL: EstadoAcao = { erro: null, sucesso: null };

export function erro(mensagem: string): EstadoAcao {
  return { erro: mensagem, sucesso: null };
}

export function sucesso(mensagem: string): EstadoAcao {
  return { erro: null, sucesso: mensagem };
}
