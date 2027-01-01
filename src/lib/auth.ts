// src/lib/auth.ts
import { SignJWT, jwtVerify } from 'jose';
import { config, DURACAO_SESSAO_SEGUNDOS } from './config';
import { erro } from './erros';
import { ehPerfil, type Perfil } from './perfis';

export const NOME_COOKIE_SESSAO = 'reciclaki_sessao';
const ALGORITMO = 'HS256';

export interface Sessao {
  id: string;
  perfil: Perfil;
}

function chave(): Uint8Array {
  return new TextEncoder().encode(config.jwtSecret);
}

export async function criarToken(sessao: Sessao): Promise<string> {
  return new SignJWT({ perfil: sessao.perfil })
    .setProtectedHeader({ alg: ALGORITMO })
    .setSubject(sessao.id)
    .setIssuedAt()
    .setExpirationTime(`${DURACAO_SESSAO_SEGUNDOS}s`)
    .sign(chave());
}

export async function lerToken(token: string | null | undefined): Promise<Sessao | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, chave(), { algorithms: [ALGORITMO] });

    if (!payload.sub || !ehPerfil(payload.perfil)) return null;

    return { id: payload.sub, perfil: payload.perfil };
  } catch {
    return null;
  }
}

export function cookieDeSessao(token: string): string {
  const partes = [
    `${NOME_COOKIE_SESSAO}=${token}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${DURACAO_SESSAO_SEGUNDOS}`,
  ];

  if (config.producao) partes.push('Secure');

  return partes.join('; ');
}

export function cookieDeLogout(): string {
  const partes = [`${NOME_COOKIE_SESSAO}=`, 'Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=0'];

  if (config.producao) partes.push('Secure');

  return partes.join('; ');
}

export function tokenDaRequisicao(req: Request): string | undefined {
  const cabecalho = req.headers.get('cookie');

  if (!cabecalho) return undefined;
  for (const par of cabecalho.split(';')) {
    const [nome, ...resto] = par.trim().split('=');

    if (nome === NOME_COOKIE_SESSAO) return resto.join('=');
  }

  return undefined;
}

export async function sessaoOpcional(req: Request): Promise<Sessao | null> {
  return lerToken(tokenDaRequisicao(req));
}

export async function exigir(req: Request, perfis: readonly Perfil[]): Promise<Sessao> {
  const sessao = await sessaoOpcional(req);

  if (!sessao) throw erro('NAO_AUTENTICADO');
  if (!perfis.includes(sessao.perfil)) throw erro('PERFIL_NAO_PERMITIDO');

  return sessao;
}
