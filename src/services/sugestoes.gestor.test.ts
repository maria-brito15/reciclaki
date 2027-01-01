// src/services/sugestoes.gestor.test.ts
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { GET as GET_LISTA } from '@/app/api/gestor/sugestoes/route';
import { PATCH } from '@/app/api/gestor/sugestoes/[id]/route';
import type { Perfil } from '@/lib/perfis';
import { restheart } from '@/lib/restheart';
import { urlCadastroPontoDaSugestao } from '@/lib/sugestoes-gestor';
import { ApoioSugestao, SugestaoPonto, type Id } from '@/models';
import { listarSugestoesGestor, moderarSugestao } from '@/services/sugestoes';
import { encerrarBanco, iniciarBanco, limparBanco } from '@/test/banco';
import { criarPontoColeta, criarTipoMaterial, criarUsuario } from '@/test/fabricas';
import { contextoDaRota, requisicao } from '@/test/sessao';
import type { Sugestao } from '@/types/api';

beforeAll(async () => {
  process.env.JWT_SECRET = 'segredo-de-teste-com-mais-de-32-caracteres';
  process.env.LIMITE_DEMANDA_POPULAR = '3';
  await iniciarBanco();
});
afterAll(encerrarBanco);
beforeEach(limparBanco);

const FOTO = 'https://exemplo.public.blob.vercel-storage.com/foto.jpg';
const URL_BASE = 'http://localhost:3000/api/gestor/sugestoes';

async function sugestao(usuarioId: Id, sobrescrever: Record<string, unknown> = {}) {
  return SugestaoPonto.create({
    usuarioId,
    localizacao: { type: 'Point', coordinates: [-43.9386, -19.9333] },
    fotoUrl: FOTO,
    descricao: 'Espaço para caçamba.',
    situacao: 'EM_ANALISE',
    criadoEm: new Date(),
    demandaPopular: false,
    ...sobrescrever,
  });
}

async function situacaoNoBanco(id: Id): Promise<string> {
  return (await SugestaoPonto.obterPorId(String(id)))!.situacao;
}

async function moderarPelaRota(perfil: Perfil | null, id: string, corpo: unknown) {
  const usuario = perfil ? await criarUsuario({ perfil }) : null;
  const req = await requisicao({
    metodo: 'PATCH',
    url: `${URL_BASE}/${id}`,
    corpo,
    perfil: perfil ?? undefined,
    usuarioId: usuario ? String(usuario._id) : undefined,
  });

  return PATCH(req, contextoDaRota({ id }));
}

async function listarPelaRota(perfil: Perfil | null) {
  const usuario = perfil ? await criarUsuario({ perfil }) : null;
  const req = await requisicao({
    url: URL_BASE,
    perfil: perfil ?? undefined,
    usuarioId: usuario ? String(usuario._id) : undefined,
  });

  return GET_LISTA(req, contextoDaRota());
}

describe('moderarSugestao', () => {
  it('aprova uma sugestão em análise', async () => {
    const autor = await criarUsuario();
    const s = await sugestao(autor._id);
    const resultado = await moderarSugestao('gestor', String(s._id), { decisao: 'APROVADA' });

    expect(resultado).toMatchObject({ id: String(s._id), situacao: 'APROVADA' });
    expect(await situacaoNoBanco(s._id)).toBe('APROVADA');
  });

  it('rejeita uma sugestão em análise', async () => {
    const s = await sugestao((await criarUsuario())._id);

    await moderarSugestao('gestor', String(s._id), { decisao: 'REJEITADA' });

    expect(await situacaoNoBanco(s._id)).toBe('REJEITADA');
  });

  it.each(['APROVADA', 'REJEITADA'] as const)(
    'sugestão já decidida (%s) → 409 e nada muda',
    async (decidida) => {
      const s = await sugestao((await criarUsuario())._id, { situacao: decidida });

      for (const decisao of ['APROVADA', 'REJEITADA'] as const) {
        await expect(moderarSugestao('gestor', String(s._id), { decisao })).rejects.toMatchObject({
          codigo: 'TRANSICAO_INVALIDA',
          status: 409,
        });
      }
      expect(await situacaoNoBanco(s._id)).toBe(decidida);
    },
  );

  it('decisões simultâneas: uma vence, as outras recebem 409', async () => {
    const s = await sugestao((await criarUsuario())._id);
    const resultados = await Promise.allSettled(
      Array.from({ length: 6 }, (_, i) =>
        moderarSugestao('gestor', String(s._id), { decisao: i % 2 ? 'APROVADA' : 'REJEITADA' }),
      ),
    );

    expect(resultados.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    for (const r of resultados.filter((x): x is PromiseRejectedResult => x.status === 'rejected')) {
      expect(r.reason).toMatchObject({ codigo: 'TRANSICAO_INVALIDA' });
    }
  });

  it('inexistente ou id malformado → 404', async () => {
    await expect(
      moderarSugestao('g', '665f0000000000000000ffff', { decisao: 'APROVADA' }),
    ).rejects.toMatchObject({ codigo: 'NAO_ENCONTRADO', status: 404 });
    await expect(moderarSugestao('g', 'lixo', { decisao: 'APROVADA' })).rejects.toMatchObject({
      codigo: 'NAO_ENCONTRADO',
    });
  });

  it('aprovar não cria ponto nem grava vínculo entre sugestão e ponto', async () => {
    const material = await criarTipoMaterial();
    const existente = await criarPontoColeta([material._id]);
    const s = await sugestao((await criarUsuario())._id);
    const antes = await restheart.obter('sugestoesPontos', String(s._id));

    await moderarSugestao('gestor', String(s._id), { decisao: 'APROVADA' });

    const depois = await restheart.obter('sugestoesPontos', String(s._id));
    const pontos = await restheart.listarFiltrado('pontosColeta');

    expect(pontos).toHaveLength(1);
    expect(String(pontos[0]!._id)).toBe(String(existente._id));
    expect(Object.keys(depois!).sort()).toEqual(Object.keys(antes!).sort());
    expect(JSON.stringify(depois)).not.toMatch(/pontoColetaId|pontoId/);
    expect({ ...depois, situacao: 'EM_ANALISE' }).toEqual(antes);
  });
});

describe('listarSugestoesGestor', () => {
  it('traz todas as situações, em análise primeiro, com totalApoios e demandaPopular', async () => {
    const autor = await criarUsuario();
    const apoiadores = await Promise.all([criarUsuario(), criarUsuario(), criarUsuario()]);
    const popular = await sugestao(autor._id, { criadoEm: new Date('2026-01-01') });
    const comUm = await sugestao(autor._id, { criadoEm: new Date('2026-02-01') });
    const aprovada = await sugestao(autor._id, { situacao: 'APROVADA' });
    const rejeitada = await sugestao(autor._id, { situacao: 'REJEITADA' });

    for (const a of apoiadores) {
      await ApoioSugestao.create({ sugestaoPontoId: popular._id, usuarioId: a._id });
    }
    await ApoioSugestao.create({ sugestaoPontoId: comUm._id, usuarioId: apoiadores[0]!._id });

    const lista = await listarSugestoesGestor('gestor');
    const por = (id: Id) => lista.find((s) => s.id === String(id))!;

    expect(lista).toHaveLength(4);
    expect(lista.slice(0, 2).map((s) => s.situacao)).toEqual(['EM_ANALISE', 'EM_ANALISE']);
    expect(lista[0]!.id).toBe(String(comUm._id));
    expect(por(popular._id)).toMatchObject({ totalApoios: 3, demandaPopular: true });
    expect(por(comUm._id)).toMatchObject({ totalApoios: 1, demandaPopular: false });
    expect([por(aprovada._id).situacao, por(rejeitada._id).situacao].sort()).toEqual([
      'APROVADA',
      'REJEITADA',
    ]);
  });

  it('lista vazia quando não há sugestões', async () => {
    expect(await listarSugestoesGestor('gestor')).toEqual([]);
  });
});

describe('rotas do gestor', () => {
  it('GET: GESTOR → 200 com a lista', async () => {
    await sugestao((await criarUsuario())._id);

    const res = await listarPelaRota('GESTOR');

    expect(res.status).toBe(200);
    expect(((await res.json()) as Sugestao[])[0]).toMatchObject({
      totalApoios: 0,
      demandaPopular: false,
    });
  });

  it.each<Perfil>(['CIDADAO', 'CATADOR'])('GET: %s → 403', async (perfil) => {
    await sugestao((await criarUsuario())._id);

    const res = await listarPelaRota(perfil);

    expect(res.status).toBe(403);
    expect(await res.text()).not.toContain('Espaço para caçamba');
  });

  it('GET: anônimo → 401', async () => {
    expect((await listarPelaRota(null)).status).toBe(401);
  });

  it('PATCH: GESTOR aprova → 200; repetir → 409', async () => {
    const s = await sugestao((await criarUsuario())._id);
    const ok = await moderarPelaRota('GESTOR', String(s._id), { decisao: 'APROVADA' });
    const repetido = await moderarPelaRota('GESTOR', String(s._id), { decisao: 'REJEITADA' });

    expect(ok.status).toBe(200);
    expect(await ok.json()).toMatchObject({ situacao: 'APROVADA' });
    expect(repetido.status).toBe(409);
    expect(await situacaoNoBanco(s._id)).toBe('APROVADA');
  });

  it.each<Perfil>(['CIDADAO', 'CATADOR'])('PATCH: %s → 403 e nada muda', async (perfil) => {
    const s = await sugestao((await criarUsuario())._id);
    const res = await moderarPelaRota(perfil, String(s._id), { decisao: 'APROVADA' });

    expect(res.status).toBe(403);
    expect(await situacaoNoBanco(s._id)).toBe('EM_ANALISE');
  });

  it('PATCH: anônimo → 401', async () => {
    const s = await sugestao((await criarUsuario())._id);

    expect((await moderarPelaRota(null, String(s._id), { decisao: 'APROVADA' })).status).toBe(401);
    expect(await situacaoNoBanco(s._id)).toBe('EM_ANALISE');
  });

  it('PATCH: decisão inválida ou ausente → 400; inexistente → 404', async () => {
    const s = await sugestao((await criarUsuario())._id);

    for (const corpo of [{ decisao: 'EM_ANALISE' }, { decisao: 'x' }, {}]) {
      const res = await moderarPelaRota('GESTOR', String(s._id), corpo);

      expect(res.status).toBe(400);
      expect((await res.json()).erro.codigo).toBe('VALIDACAO');
    }
    expect(await situacaoNoBanco(s._id)).toBe('EM_ANALISE');
    expect(
      (await moderarPelaRota('GESTOR', '665f0000000000000000ffff', { decisao: 'APROVADA' })).status,
    ).toBe(404);
  });
});

describe('botão "Cadastrar ponto a partir desta sugestão"', () => {
  it('leva latitude e longitude nas posições certas ([lng, lat] → lat=..&lng=..)', () => {
    expect(urlCadastroPontoDaSugestao([-43.9386, -19.9333])).toBe(
      '/gestor/pontos/novo?lat=-19.9333&lng=-43.9386',
    );
  });
});
