import { getSessionCookie } from 'better-auth/cookies';
import { NextResponse, type NextRequest } from 'next/server';

/**
 * Checagem rápida: sem cookie de login, nem abre as áreas internas.
 * A checagem de verdade (papel, escola, matrícula) é feita no servidor de cada área.
 */
export function proxy(request: NextRequest) {
  if (getSessionCookie(request)) return NextResponse.next();

  const { pathname } = request.nextUrl;
  const login = pathname.startsWith('/portal') ? '/portal/entrar' : '/entrar';
  return NextResponse.redirect(new URL(login, request.url));
}

export const config = {
  matcher: [
    '/painel/:path*',
    '/professor/:path*',
    '/admin/:path*',
    '/escolher-area',
    '/trocar-senha',
    '/portal',
    '/portal/mensalidades/:path*',
    '/portal/horarios/:path*',
    '/portal/avisos/:path*',
  ],
};
