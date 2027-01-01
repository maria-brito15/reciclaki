// src/middleware.ts
import { NextResponse, type NextRequest } from 'next/server';
import { NOME_COOKIE_SESSAO, lerToken } from '@/lib/auth';

const AREAS_DE_PARTICIPANTE = ['/perfil', '/descartes', '/resgates', '/denuncias', '/sugestoes'];

function dentroDe(caminho: string, base: string): boolean {
  return caminho === base || caminho.startsWith(`${base}/`);
}

function redirecionar(req: NextRequest, destino: string): NextResponse {
  const url = req.nextUrl.clone();

  url.pathname = destino;
  url.search = '';

  return NextResponse.redirect(url);
}

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const exigeGestor = dentroDe(pathname, '/gestor');
  const exigeCatador = dentroDe(pathname, '/catador');
  const exigeParticipante = AREAS_DE_PARTICIPANTE.some((area) => dentroDe(pathname, area));

  if (!exigeGestor && !exigeCatador && !exigeParticipante) return NextResponse.next();

  const sessao = await lerToken(req.cookies.get(NOME_COOKIE_SESSAO)?.value);

  if (!sessao) {
    const url = req.nextUrl.clone();

    url.pathname = '/entrar';
    url.search = '';
    url.searchParams.set('proxima', `${pathname}${search}`);

    return NextResponse.redirect(url);
  }

  if (exigeGestor) {
    return sessao.perfil === 'GESTOR' ? NextResponse.next() : redirecionar(req, '/');
  }

  if (sessao.perfil === 'GESTOR') return redirecionar(req, '/gestor/denuncias');
  if (exigeCatador && sessao.perfil !== 'CATADOR') return redirecionar(req, '/');

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/perfil/:path*',
    '/descartes/:path*',
    '/resgates/:path*',
    '/denuncias/:path*',
    '/sugestoes/:path*',
    '/catador/:path*',
    '/gestor/:path*',
  ],
};
