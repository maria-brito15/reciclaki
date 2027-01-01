// src/services/resgates.gestor.rotas.test.ts
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { GET as GET_CONSULTAR } from '@/app/api/gestor/resgates/[codigo]/route';
import { PATCH as PATCH_UTILIZAR } from '@/app/api/resgates/[codigo]/utilizar/route';
import type { Perfil } from '@/lib/perfis';
import { restheart } from '@/lib/restheart';
import { encerrarBanco, iniciarBanco, limparBanco } from '@/test/banco';
import { criarRecompensa, criarResgate, criarUsuario } from '@/test/fabricas';
import { contextoDaRota, requisicao } from '@/test/sessao';

beforeAll(async () => {
  process.env.JWT_SECRET = 'segredo-de-teste-com-mais-de-32-caracteres';
  await iniciarBanco();
});
afterAll(encerrarBanco);
beforeEach(limparBanco);

const urlUtilizar = (codigo: string) => `http://localhost:3000/api/resgates/${codigo}/utilizar`;
const urlConsultar = (codigo: string) => `http://localhost:3000/api/gestor/resgates/${codigo}`;

async function utilizar(perfil: Perfil | null, codigo: string) {
  const usuario = perfil ? await criarUsuario({ perfil }) : null;
  const req = await requisicao({
    metodo: 'PATCH',
    url: urlUtilizar(codigo),
    perfil: perfil ?? undefined,
    usuarioId: usuario ? String(usuario._id) : undefined,
  });

  return PATCH_UTILIZAR(req, contextoDaRota({ codigo }));
}

async function consultar(perfil: Perfil | null, codigo: string) {
  const usuario = perfil ? await criarUsuario({ perfil }) : null;
  const req = await requisicao({
    url: urlConsultar(codigo),
    perfil: perfil ?? undefined,
    usuarioId: usuario ? String(usuario._id) : undefined,
  });

  return GET_CONSULTAR(req, contextoDaRota({ codigo }));
}

async function situacaoNoBanco(codigo: string): Promise<string | undefined> {
  const [documento] = await restheart.listarFiltrado('resgates', { filtro: { codigo }, limite: 1 });

  return documento?.situacao as string | undefined;
}

describe('PATCH /api/resgates/:codigo/utilizar', () => {
  it('GESTOR marca UTILIZADO → 200 com o resgate atualizado', async () => {
    const resgate = await criarResgate();
    const res = await utilizar('GESTOR', resgate.codigo);

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ codigo: resgate.codigo, situacao: 'UTILIZADO' });
  });

  it('repetir → 409 RESGATE_JA_UTILIZADO', async () => {
    const resgate = await criarResgate();

    expect((await utilizar('GESTOR', resgate.codigo)).status).toBe(200);

    const res = await utilizar('GESTOR', resgate.codigo);

    expect(res.status).toBe(409);
    expect((await res.json()).erro.codigo).toBe('RESGATE_JA_UTILIZADO');
  });

  it('código inexistente → 404', async () => {
    const res = await utilizar('GESTOR', 'RES-2026-99999');

    expect(res.status).toBe(404);
    expect((await res.json()).erro.codigo).toBe('NAO_ENCONTRADO');
  });

  it.each<Perfil>(['CIDADAO', 'CATADOR'])(
    '%s → 403 e o resgate continua DISPONIVEL',
    async (perfil) => {
      const resgate = await criarResgate();
      const res = await utilizar(perfil, resgate.codigo);

      expect(res.status).toBe(403);
      expect(await situacaoNoBanco(resgate.codigo)).toBe('DISPONIVEL');
    },
  );

  it('o dono do resgate também não pode validar o próprio código → 403', async () => {
    const dono = await criarUsuario({ perfil: 'CIDADAO' });
    const resgate = await criarResgate({ usuarioId: dono._id });
    const res = await PATCH_UTILIZAR(
      await requisicao({
        metodo: 'PATCH',
        url: urlUtilizar(resgate.codigo),
        perfil: 'CIDADAO',
        usuarioId: String(dono._id),
      }),
      contextoDaRota({ codigo: resgate.codigo }),
    );

    expect(res.status).toBe(403);
    expect(await situacaoNoBanco(resgate.codigo)).toBe('DISPONIVEL');
  });

  it('sem sessão → 401', async () => {
    const resgate = await criarResgate();

    expect((await utilizar(null, resgate.codigo)).status).toBe(401);
    expect(await situacaoNoBanco(resgate.codigo)).toBe('DISPONIVEL');
  });
});

describe('GET /api/gestor/resgates/:codigo', () => {
  it('GESTOR consulta → 200 com recompensa, situação e nome de quem resgatou', async () => {
    const usuario = await criarUsuario({ nome: 'Rosana Lima' });
    const recompensa = await criarRecompensa({ descricao: 'Vale-transporte' });
    const resgate = await criarResgate({ usuarioId: usuario._id, recompensaId: recompensa._id });
    const res = await consultar('GESTOR', resgate.codigo);

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      codigo: resgate.codigo,
      descricao: 'Vale-transporte',
      situacao: 'DISPONIVEL',
      usuarioNome: 'Rosana Lima',
    });
  });

  it('consultar não altera a situação', async () => {
    const resgate = await criarResgate();

    await consultar('GESTOR', resgate.codigo);

    expect(await situacaoNoBanco(resgate.codigo)).toBe('DISPONIVEL');
  });

  it('código inexistente → 404', async () => {
    const res = await consultar('GESTOR', 'RES-2026-99999');

    expect(res.status).toBe(404);
    expect((await res.json()).erro.codigo).toBe('NAO_ENCONTRADO');
  });

  it.each<Perfil>(['CIDADAO', 'CATADOR'])('%s → 403', async (perfil) => {
    const resgate = await criarResgate();
    const res = await consultar(perfil, resgate.codigo);

    expect(res.status).toBe(403);
    expect(await res.text()).not.toContain(resgate.codigo);
  });

  it('sem sessão → 401', async () => {
    const resgate = await criarResgate();

    expect((await consultar(null, resgate.codigo)).status).toBe(401);
  });
});
