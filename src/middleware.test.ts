// src/middleware.test.ts
import { NextRequest } from 'next/server';
import { beforeAll, describe, expect, it } from 'vitest';
import { middleware } from '@/middleware';
import { cookieDaSessao } from '@/test/sessao';

const ID = '665f00000000000000000101';

beforeAll(() => {
  process.env.JWT_SECRET = 'segredo-de-teste-com-mais-de-32-caracteres';
});

async function chamar(caminho: string, cookie?: string) {
  const req = new NextRequest(`http://localhost:3000${caminho}`, {
    headers: cookie ? { cookie } : undefined,
  });

  return middleware(req);
}

describe('middleware de acesso', () => {
  it('TC-30: /perfil sem cookie redireciona para /entrar?proxima=%2Fperfil', async () => {
    const resposta = await chamar('/perfil');
    const destino = new URL(resposta.headers.get('location')!);

    expect(resposta.status).toBe(307);
    expect(destino.pathname).toBe('/entrar');
    expect(destino.search).toBe('?proxima=%2Fperfil');
  });

  it('TC-31: /perfil com cookie de CIDADAO passa', async () => {
    const resposta = await chamar('/perfil', await cookieDaSessao('CIDADAO', ID));

    expect(resposta.headers.get('location')).toBeNull();
    expect(resposta.headers.get('x-middleware-next')).toBe('1');
  });

  it('TC-32: GESTOR em /perfil vai para /gestor/denuncias', async () => {
    const resposta = await chamar('/perfil', await cookieDaSessao('GESTOR', ID));

    expect(new URL(resposta.headers.get('location')!).pathname).toBe('/gestor/denuncias');
  });

  it('TC-33: CIDADAO em /gestor/denuncias vai para /', async () => {
    const resposta = await chamar('/gestor/denuncias', await cookieDaSessao('CIDADAO', ID));

    expect(new URL(resposta.headers.get('location')!).pathname).toBe('/');
  });
});
