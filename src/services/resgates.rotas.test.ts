// src/services/resgates.rotas.test.ts
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { GET as GET_RECOMPENSAS } from '@/app/api/recompensas/route';
import { GET as GET_MEUS } from '@/app/api/resgates/meus/route';
import { POST } from '@/app/api/resgates/route';
import type { Perfil } from '@/lib/perfis';
import { Recompensa } from '@/models';
import { encerrarBanco, iniciarBanco, limparBanco } from '@/test/banco';
import { criarUsuario } from '@/test/fabricas';
import { contextoDaRota, requisicao } from '@/test/sessao';

const URL_RESGATES = 'http://localhost:3000/api/resgates';

beforeAll(async () => {
  process.env.JWT_SECRET = 'segredo-de-teste-com-mais-de-32-caracteres';
  await iniciarBanco();
});
afterAll(encerrarBanco);
beforeEach(limparBanco);

async function postar(perfil: Perfil | null, recompensaId: string, saldoPontos = 30) {
  const usuario = perfil ? await criarUsuario({ perfil, saldoPontos }) : null;
  const req = await requisicao({
    metodo: 'POST',
    url: URL_RESGATES,
    corpo: { recompensaId },
    perfil: perfil ?? undefined,
    usuarioId: usuario?._id.toString(),
  });

  return POST(req, contextoDaRota());
}

async function recompensa(dataValidade = new Date('2099-12-31T23:59:59Z')) {
  return Recompensa.create({ descricao: 'Vale-transporte', custoPontos: 15, dataValidade });
}

describe('rotas de recompensas e resgates', () => {
  it('GET /api/recompensas é público e lista com a marca de vencida', async () => {
    await recompensa();
    await recompensa(new Date('2020-01-01T00:00:00Z'));

    const res = await GET_RECOMPENSAS(await requisicao(), contextoDaRota());
    const corpo = await res.json();

    expect(res.status).toBe(200);
    expect(corpo).toHaveLength(2);
    expect(corpo.map((r: { vencida: boolean }) => r.vencida).sort()).toEqual([false, true]);
  });

  it('POST /api/resgates devolve 201 com { resgate, saldoPontos }', async () => {
    const r = await recompensa();
    const res = await postar('CIDADAO', String(r._id));
    const corpo = await res.json();

    expect(res.status).toBe(201);
    expect(corpo.saldoPontos).toBe(15);
    expect(corpo.resgate).toMatchObject({ situacao: 'DISPONIVEL', pontosUtilizados: 15 });
  });

  it('POST /api/resgates sem sessão → 401', async () => {
    const r = await recompensa();

    expect((await postar(null, String(r._id))).status).toBe(401);
  });

  it('POST /api/resgates como GESTOR → 403', async () => {
    const r = await recompensa();

    expect((await postar('GESTOR', String(r._id))).status).toBe(403);
  });

  it('POST /api/resgates com recompensa vencida → 422', async () => {
    const r = await recompensa(new Date('2020-01-01T00:00:00Z'));
    const res = await postar('CATADOR', String(r._id));

    expect(res.status).toBe(422);
    expect((await res.json()).erro.codigo).toBe('RECOMPENSA_VENCIDA');
  });

  it('POST /api/resgates repetido → 409 e GET /meus lista um resgate', async () => {
    const usuario = await criarUsuario({ saldoPontos: 45 });
    const r = await recompensa();
    const enviar = async () =>
      POST(
        await requisicao({
          metodo: 'POST',
          url: URL_RESGATES,
          corpo: { recompensaId: String(r._id) },
          perfil: usuario.perfil,
          usuarioId: String(usuario._id),
        }),
        contextoDaRota(),
      );

    expect((await enviar()).status).toBe(201);
    expect((await enviar()).status).toBe(409);

    const meus = await GET_MEUS(
      await requisicao({ perfil: usuario.perfil, usuarioId: String(usuario._id) }),
      contextoDaRota(),
    );

    expect(meus.status).toBe(200);
    expect(await meus.json()).toHaveLength(1);
  });
});
