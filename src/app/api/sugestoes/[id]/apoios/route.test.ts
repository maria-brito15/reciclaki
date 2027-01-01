// src/app/api/sugestoes/[id]/apoios/route.test.ts
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { CENTRO_BH } from '@/lib/geo';
import type { Perfil } from '@/lib/perfis';
import { ApoioSugestao, SugestaoPonto, type SituacaoSugestao } from '@/models';
import { encerrarBanco, iniciarBanco, limparBanco } from '@/test/banco';
import { criarUsuario } from '@/test/fabricas';
import { contextoDaRota, requisicao } from '@/test/sessao';
import { GET as GET_ID } from '../route';
import { POST } from './route';

beforeAll(async () => {
  process.env.JWT_SECRET = 'x'.repeat(40);
  await iniciarBanco();
});
afterAll(async () => {
  await encerrarBanco();
});
beforeEach(async () => {
  await limparBanco();
});

async function novaSugestao(situacao: SituacaoSugestao = 'EM_ANALISE') {
  const autor = await criarUsuario();
  const sugestao = await SugestaoPonto.create({
    usuarioId: autor._id,
    localizacao: { type: 'Point', coordinates: [CENTRO_BH.lng, CENTRO_BH.lat] },
    fotoUrl: 'https://exemplo.public.blob.vercel-storage.com/foto.jpg',
    descricao: 'Esquina movimentada sem ponto de coleta.',
    situacao,
  });

  return { id: sugestao._id.toString(), autorId: autor._id.toString() };
}

async function novoUsuario(perfil: Perfil = 'CIDADAO'): Promise<string> {
  return (await criarUsuario({ perfil }))._id.toString();
}

async function apoiar(id: string, usuarioId?: string, perfil: Perfil = 'CIDADAO') {
  return POST(
    await requisicao({
      metodo: 'POST',
      url: `http://localhost:3000/api/sugestoes/${id}/apoios`,
      ...(usuarioId ? { perfil, usuarioId } : {}),
    }),
    contextoDaRota({ id }),
  );
}

describe('POST /api/sugestoes/:id/apoios', () => {
  it('200 com o contrato { totalApoios, demandaPopular }', async () => {
    const { id } = await novaSugestao();
    const eu = await novoUsuario();
    const res = await apoiar(id, eu);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ totalApoios: 1, demandaPopular: false });

    const detalhe = await GET_ID(
      await requisicao({ perfil: 'CIDADAO', usuarioId: eu }),
      contextoDaRota({ id }),
    );

    expect(await detalhe.json()).toMatchObject({ totalApoios: 1, apoiadaPorMim: true });
  });

  it('CATADOR também apoia', async () => {
    const { id } = await novaSugestao();

    expect((await apoiar(id, await novoUsuario('CATADOR'), 'CATADOR')).status).toBe(200);
  });

  it('409 JA_APOIOU no apoio repetido', async () => {
    const { id } = await novaSugestao();
    const eu = await novoUsuario();

    await apoiar(id, eu);

    const res = await apoiar(id, eu);

    expect(res.status).toBe(409);
    expect((await res.json()).erro.codigo).toBe('JA_APOIOU');
    expect((await ApoioSugestao.listar()).length).toBe(1);
  });

  it('422 AUTOR_NAO_APOIA quando o autor apoia', async () => {
    const { id, autorId } = await novaSugestao();
    const res = await apoiar(id, autorId);

    expect(res.status).toBe(422);
    expect((await res.json()).erro.codigo).toBe('AUTOR_NAO_APOIA');
  });

  it('422 SUGESTAO_NAO_ABERTA para sugestão já decidida', async () => {
    const { id } = await novaSugestao('REJEITADA');
    const res = await apoiar(id, await novoUsuario());

    expect(res.status).toBe(422);
    expect((await res.json()).erro.codigo).toBe('SUGESTAO_NAO_ABERTA');
  });

  it('403 para GESTOR', async () => {
    const { id } = await novaSugestao();
    const res = await apoiar(id, await novoUsuario('GESTOR'), 'GESTOR');

    expect(res.status).toBe(403);
    expect((await ApoioSugestao.listar()).length).toBe(0);
  });

  it('401 sem login', async () => {
    const { id } = await novaSugestao();

    expect((await apoiar(id)).status).toBe(401);
  });

  it('404 para id malformado', async () => {
    expect((await apoiar('abc', await novoUsuario())).status).toBe(404);
  });
});
