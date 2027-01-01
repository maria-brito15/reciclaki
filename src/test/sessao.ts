// src/test/sessao.ts
import { NOME_COOKIE_SESSAO, criarToken } from '@/lib/auth';
import type { Perfil } from '@/lib/perfis';

interface OpcoesRequisicao {
  metodo?: string;
  corpo?: unknown;
  perfil?: Perfil;
  usuarioId?: string;
  url?: string;
}

export async function cookieDaSessao(perfil: Perfil, usuarioId: string): Promise<string> {
  const token = await criarToken({ id: usuarioId, perfil });

  return `${NOME_COOKIE_SESSAO}=${token}`;
}

export async function requisicao(opcoes: OpcoesRequisicao = {}): Promise<Request> {
  const {
    metodo = 'GET',
    corpo,
    perfil,
    usuarioId,
    url = 'http://localhost:3000/api/teste',
  } = opcoes;
  const headers: Record<string, string> = { origin: new URL(url).origin };

  if (perfil && usuarioId) headers.cookie = await cookieDaSessao(perfil, usuarioId);
  if (corpo !== undefined) headers['content-type'] = 'application/json';

  return new Request(url, {
    method: metodo,
    headers,
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
}

export function contextoDaRota<P extends Record<string, string> = Record<string, string>>(
  params: P = {} as P,
) {
  return { params: Promise.resolve(params) };
}
