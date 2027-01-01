// src/services/autenticacao.rotas.test.ts
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { POST as CADASTRO } from '@/app/api/auth/cadastro/route';
import { POST as LOGIN } from '@/app/api/auth/login/route';
import { POST as LOGOUT } from '@/app/api/auth/logout/route';
import { GET as ME, PATCH as ME_PATCH } from '@/app/api/me/route';
import { GET as ORGANIZACOES } from '@/app/api/organizacoes/route';
import { limparFalhas, MAX_FALHAS } from '@/lib/limite-tentativas';
import { Organizacao } from '@/models';
import { encerrarBanco, iniciarBanco, limparBanco } from '@/test/banco';
import { cpfValido, criarUsuario, SENHA_DE_TESTE } from '@/test/fabricas';
import { contextoDaRota, requisicao } from '@/test/sessao';

const URL_BASE = 'http://localhost:3000/api';

beforeAll(async () => {
  process.env.JWT_SECRET = 'segredo-de-teste-com-mais-de-32-caracteres';
  await iniciarBanco();
});
afterAll(encerrarBanco);
beforeEach(async () => {
  limparFalhas();
  await limparBanco();
});

function corpoDeCadastro(sobrescrever: Record<string, unknown> = {}) {
  return {
    nome: 'Maria da Silva',
    cpf: cpfValido(),
    email: 'maria@teste.com',
    senha: 'senha-segura-123',
    telefone: '31999990000',
    dataNascimento: '1990-05-10',
    perfil: 'CIDADAO',
    endereco: {
      logradouro: 'Rua A',
      numero: '10',
      bairro: 'Centro',
      cidade: 'Belo Horizonte',
      estado: 'MG',
      cep: '30110000',
    },
    ...sobrescrever,
  };
}

async function cadastrar(corpo: unknown) {
  return CADASTRO(
    await requisicao({ metodo: 'POST', url: `${URL_BASE}/auth/cadastro`, corpo }),
    contextoDaRota(),
  );
}

async function entrar(corpo: unknown) {
  return LOGIN(
    await requisicao({ metodo: 'POST', url: `${URL_BASE}/auth/login`, corpo }),
    contextoDaRota(),
  );
}

function cookieDe(resposta: Response): string {
  return (resposta.headers.get('set-cookie') ?? '').split(';')[0]!;
}

function comCookie(url: string, metodo: string, cookie: string, corpo?: unknown): Request {
  return new Request(url, {
    method: metodo,
    headers: {
      origin: new URL(url).origin,
      cookie,
      ...(corpo !== undefined ? { 'content-type': 'application/json' } : {}),
    },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
}

describe('rotas de autenticação', () => {
  it('TC-23: cadastro devolve 201 com cookie HttpOnly que vale em GET /api/me', async () => {
    const resposta = await cadastrar(corpoDeCadastro());
    const setCookie = resposta.headers.get('set-cookie') ?? '';

    expect(resposta.status).toBe(201);
    expect(setCookie).toContain('reciclaki_sessao=');
    expect(setCookie).toContain('HttpOnly');

    const me = await ME(comCookie(`${URL_BASE}/me`, 'GET', cookieDe(resposta)), contextoDaRota());
    const json = await me.json();

    expect(me.status).toBe(200);
    expect(json.email).toBe('maria@teste.com');
    expect(json.saldoPontos).toBe(0);
  });

  it('TC-24: cadastro com perfil GESTOR devolve 403, não 400', async () => {
    const resposta = await cadastrar(corpoDeCadastro({ perfil: 'GESTOR' }));
    const json = await resposta.json();

    expect(resposta.status).toBe(403);
    expect(json.erro.codigo).toBe('PERFIL_NAO_PERMITIDO');
    expect(resposta.headers.get('set-cookie')).toBeNull();
  });

  it('TC-25: login com senha errada e com e-mail inexistente dão 401 idênticos, sem cookie', async () => {
    await criarUsuario({ email: 'existe@teste.com' });

    const errada = await entrar({ email: 'existe@teste.com', senha: 'senha-errada-1' });
    const inexistente = await entrar({ email: 'nao@teste.com', senha: 'senha-errada-1' });
    const textoErrada = await errada.text();
    const textoInexistente = await inexistente.text();

    expect(errada.status).toBe(401);
    expect(inexistente.status).toBe(401);
    expect(textoErrada).toBe(textoInexistente);
    expect(JSON.parse(textoErrada).erro.codigo).toBe('CREDENCIAIS_INVALIDAS');
    expect(errada.headers.get('set-cookie')).toBeNull();
    expect(inexistente.headers.get('set-cookie')).toBeNull();
  });

  it('TC-26: GET /api/me sem cookie dá 401 e PATCH com saldoPontos dá 400', async () => {
    const anonimo = await ME(await requisicao({ url: `${URL_BASE}/me` }), contextoDaRota());
    const usuario = await criarUsuario();
    const proibido = await ME_PATCH(
      await requisicao({
        metodo: 'PATCH',
        url: `${URL_BASE}/me`,
        corpo: { saldoPontos: 9999 },
        perfil: 'CIDADAO',
        usuarioId: String(usuario._id),
      }),
      contextoDaRota(),
    );

    expect(anonimo.status).toBe(401);
    expect(proibido.status).toBe(400);
    expect((await proibido.json()).erro.codigo).toBe('VALIDACAO');
  });

  it('TC-27: logout devolve 204 com Max-Age=0', async () => {
    const usuario = await criarUsuario();
    const resposta = await LOGOUT(
      await requisicao({
        metodo: 'POST',
        url: `${URL_BASE}/auth/logout`,
        perfil: 'CIDADAO',
        usuarioId: String(usuario._id),
      }),
      contextoDaRota(),
    );

    expect(resposta.status).toBe(204);
    expect(resposta.headers.get('set-cookie')).toContain('Max-Age=0');
  });

  it('TC-28: GET /api/organizacoes responde 200 sem login e só com id e razaoSocial', async () => {
    await Organizacao.create({
      tipoOrganizacao: 'COOPERATIVA',
      razaoSocial: 'Cooperativa Teste',
      cnpj: '11.222.333/0001-81',
      nomeContato: 'Contato',
      telefone: '31333344444',
      email: 'coop@teste.com',
      endereco: {
        logradouro: 'Rua B',
        numero: '1',
        bairro: 'Barreiro',
        cidade: 'Belo Horizonte',
        estado: 'MG',
        cep: '30000000',
      },
    });

    const resposta = await ORGANIZACOES(
      await requisicao({ url: `${URL_BASE}/organizacoes` }),
      contextoDaRota(),
    );
    const lista = await resposta.json();

    expect(resposta.status).toBe(200);
    expect(lista).toHaveLength(1);
    expect(Object.keys(lista[0]).sort()).toEqual(['id', 'razaoSocial']);
  });

  it('bloqueia o login após falhas seguidas, mesmo com a senha certa, sem afetar outra conta', async () => {
    await criarUsuario({ email: 'alvo@teste.com' });
    await criarUsuario({ email: 'outra@teste.com' });

    for (let i = 0; i < MAX_FALHAS; i++) {
      expect((await entrar({ email: 'alvo@teste.com', senha: 'senha-errada-1' })).status).toBe(401);
    }

    const bloqueado = await entrar({ email: 'alvo@teste.com', senha: SENHA_DE_TESTE });

    expect(bloqueado.status).toBe(429);
    expect((await bloqueado.json()).erro.codigo).toBe('MUITAS_TENTATIVAS');
    expect((await entrar({ email: 'outra@teste.com', senha: SENHA_DE_TESTE })).status).toBe(200);
  });

  it('TC-29: nenhuma resposta traz senhaHash nem o CPF completo', async () => {
    const cpf = cpfValido();
    const digitos = cpf.replace(/\D/g, '');
    const mascarado = `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6, 9)}-${digitos.slice(9)}`;
    const cadastro = await cadastrar(corpoDeCadastro({ cpf }));
    const cookie = cookieDe(cadastro);
    const login = await entrar({ email: 'maria@teste.com', senha: 'senha-segura-123' });
    const me = await ME(comCookie(`${URL_BASE}/me`, 'GET', cookie), contextoDaRota());
    const patch = await ME_PATCH(
      comCookie(`${URL_BASE}/me`, 'PATCH', cookie, { nome: 'Maria Souza' }),
      contextoDaRota(),
    );

    for (const resposta of [cadastro, login, me, patch]) {
      const texto = await resposta.clone().text();

      expect(resposta.status).toBeLessThan(300);
      expect(texto).not.toContain('senhaHash');
      expect(texto).not.toContain('$2');
      expect(texto).not.toContain(digitos);
      expect(texto).not.toContain(mascarado);
      expect(JSON.parse(texto).cpf).toMatch(/^\*\*\*\./);
    }
  });

  it('login correto devolve 200 com cookie', async () => {
    await criarUsuario({ email: 'ok@teste.com' });

    const resposta = await entrar({ email: 'ok@teste.com', senha: SENHA_DE_TESTE });

    expect(resposta.status).toBe(200);
    expect(resposta.headers.get('set-cookie')).toContain('reciclaki_sessao=');
  });
});
