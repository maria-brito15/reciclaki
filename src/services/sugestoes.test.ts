// src/services/sugestoes.test.ts
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ApoioSugestao, ObjectId, SugestaoPonto, type Id } from '@/models';
import { RAIO_MAXIMO_METROS } from '@/lib/geo';
import { GET as GET_DETALHE } from '@/app/api/sugestoes/[id]/route';
import { GET as GET_LISTA, POST } from '@/app/api/sugestoes/route';
import { listarSugestoesQuerySchema } from '@/schemas/sugestoes';
import { buscarSugestao, criarSugestao, listarSugestoes } from '@/services/sugestoes';
import { encerrarBanco, iniciarBanco, limparBanco } from '@/test/banco';
import { criarUsuario } from '@/test/fabricas';
import { contextoDaRota, requisicao } from '@/test/sessao';

const FOTO = 'https://exemplo.public.blob.vercel-storage.com/foto.jpg';
const URL_SUGESTOES = 'http://localhost:3000/api/sugestoes';
const FILTRO = listarSugestoesQuerySchema.parse({});
const CENTRO: [number, number] = [-43.9345, -19.9167];

beforeAll(async () => {
  process.env.JWT_SECRET = 'segredo-de-teste-com-mais-de-32-caracteres';
  await iniciarBanco();
});
afterAll(encerrarBanco);
beforeEach(limparBanco);

async function sugestao(usuarioId: Id, sobrescrever: Record<string, unknown> = {}) {
  return SugestaoPonto.create({
    usuarioId,
    localizacao: { type: 'Point', coordinates: CENTRO },
    fotoUrl: FOTO,
    descricao: 'Espaço para caçamba.',
    situacao: 'EM_ANALISE',
    criadoEm: new Date(),
    demandaPopular: false,
    ...sobrescrever,
  });
}

async function postar(perfil: 'CIDADAO' | 'CATADOR' | 'GESTOR' | null, corpo: unknown) {
  const usuario = perfil ? await criarUsuario({ perfil }) : null;
  const req = await requisicao({
    metodo: 'POST',
    url: URL_SUGESTOES,
    corpo,
    perfil: perfil ?? undefined,
    usuarioId: usuario?._id.toString(),
  });

  return POST(req, contextoDaRota());
}

describe('criar sugestão', () => {
  it('nasce em análise, sem demanda popular e com o usuário da sessão', async () => {
    const autor = await criarUsuario();
    const antes = Date.now();
    const criada = await criarSugestao(
      { id: autor._id.toString(), perfil: 'CIDADAO' },
      { localizacao: CENTRO, fotoUrl: FOTO, descricao: 'Local bom' },
    );
    const salva = await SugestaoPonto.obterPorId(criada.id);

    expect(criada.situacao).toBe('EM_ANALISE');
    expect(criada.demandaPopular).toBe(false);
    expect(criada.totalApoios).toBe(0);
    expect(salva?.usuarioId.toString()).toBe(autor._id.toString());
    expect(salva!.criadoEm.getTime()).toBeGreaterThanOrEqual(antes);
  });

  it('ignora usuarioId, situação e criadoEm enviados no corpo', async () => {
    const outro = await criarUsuario();
    const res = await postar('CATADOR', {
      localizacao: CENTRO,
      fotoUrl: FOTO,
      descricao: 'Local sem ponto de coleta.',
      usuarioId: outro._id.toString(),
      situacao: 'APROVADA',
      demandaPopular: true,
      criadoEm: '2000-01-01T00:00:00Z',
    });
    const json = await res.json();
    const salva = await SugestaoPonto.obterPorId(json.id);

    expect(res.status).toBe(201);
    expect(salva?.usuarioId.toString()).not.toBe(outro._id.toString());
    expect(salva?.situacao).toBe('EM_ANALISE');
    expect(salva?.demandaPopular).toBe(false);
    expect(new Date(String(salva!.criadoEm)).getFullYear()).toBeGreaterThan(2000);
  });

  it.each([
    ['localizacao', { fotoUrl: FOTO, descricao: 'x' }],
    ['fotoUrl', { localizacao: CENTRO, descricao: 'x' }],
    ['descricao', { localizacao: CENTRO, fotoUrl: FOTO }],
    ['descricao', { localizacao: CENTRO, fotoUrl: FOTO, descricao: '   ' }],
    ['localizacao.0', { localizacao: [200, 0], fotoUrl: FOTO, descricao: 'x' }],
    ['localizacao.1', { localizacao: [0, -91], fotoUrl: FOTO, descricao: 'x' }],
  ])('rejeita corpo inválido em %s', async (campo, corpo) => {
    const res = await postar('CIDADAO', corpo);
    const json = await res.json();

    expect(res.status).toBe(400);
    expect(json.erro.codigo).toBe('VALIDACAO');
    expect(json.erro.campos[campo]).toBeTruthy();
    expect(await SugestaoPonto.listar().then((itens) => itens.length)).toBe(0);
  });

  it('rejeita descrição curta ou longa demais e foto vazia, com mensagem por campo', async () => {
    const base = { localizacao: CENTRO, fotoUrl: FOTO, descricao: 'Local sem ponto de coleta.' };
    const curta = await (await postar('CIDADAO', { ...base, descricao: 'curta' })).json();
    const longa = await (await postar('CIDADAO', { ...base, descricao: 'a'.repeat(501) })).json();
    const semFoto = await (await postar('CIDADAO', { ...base, fotoUrl: '' })).json();

    expect(curta.erro.campos.descricao).toBe('Descreva a sugestão com ao menos 10 caracteres.');
    expect(longa.erro.campos.descricao).toBe('A descrição pode ter até 500 caracteres.');
    expect(semFoto.erro.campos.fotoUrl).toBe('A foto é obrigatória.');
    expect(await SugestaoPonto.listar().then((itens) => itens.length)).toBe(0);
  });

  it('aceita descrição com 10 e com 500 caracteres', async () => {
    const base = { localizacao: CENTRO, fotoUrl: FOTO };
    const minima = await postar('CIDADAO', { ...base, descricao: 'a'.repeat(10) });
    const maxima = await postar('CATADOR', { ...base, descricao: 'a'.repeat(500) });

    expect(minima.status).toBe(201);
    expect(maxima.status).toBe(201);
  });

  it('gestor recebe 403 e anônimo 401', async () => {
    const corpo = { localizacao: CENTRO, fotoUrl: FOTO, descricao: 'x' };
    const gestor = await postar('GESTOR', corpo);
    const anonimo = await postar(null, corpo);

    expect(gestor.status).toBe(403);
    expect((await gestor.json()).erro.codigo).toBe('PERFIL_NAO_PERMITIDO');
    expect(anonimo.status).toBe(401);
    expect(await SugestaoPonto.listar().then((itens) => itens.length)).toBe(0);
  });
});

describe('listar sugestões', () => {
  it('traz só em análise, com totalApoios e apoiadaPorMim', async () => {
    const autor = await criarUsuario();
    const a = await criarUsuario();
    const b = await criarUsuario();
    const popular = await sugestao(autor._id);
    const vazia = await sugestao(autor._id);

    await sugestao(autor._id, { situacao: 'APROVADA' });
    await sugestao(autor._id, { situacao: 'REJEITADA' });
    await Promise.all([
      ApoioSugestao.create({ sugestaoPontoId: popular._id, usuarioId: a._id }),
      ApoioSugestao.create({ sugestaoPontoId: popular._id, usuarioId: b._id }),
    ]);

    const paraA = await listarSugestoes(a._id.toString(), FILTRO);
    const paraAutor = await listarSugestoes(autor._id.toString(), FILTRO);
    const doA = (id: Id) => paraA.itens.find((s) => s.id === id.toString())!;

    expect(paraA.total).toBe(2);
    expect(paraA.itens.every((s) => s.situacao === 'EM_ANALISE')).toBe(true);
    expect(doA(popular._id).totalApoios).toBe(2);
    expect(doA(popular._id).apoiadaPorMim).toBe(true);
    expect(doA(vazia._id).totalApoios).toBe(0);
    expect(doA(vazia._id).apoiadaPorMim).toBe(false);
    expect(paraAutor.itens.every((s) => !s.apoiadaPorMim)).toBe(true);
  });

  it('gestor também lista', async () => {
    const autor = await criarUsuario();
    const gestor = await criarUsuario({ perfil: 'GESTOR' });

    await sugestao(autor._id);

    const req = await requisicao({
      url: URL_SUGESTOES,
      perfil: 'GESTOR',
      usuarioId: gestor._id.toString(),
    });
    const res = await GET_LISTA(req, contextoDaRota());

    expect(res.status).toBe(200);
    expect((await res.json()).total).toBe(1);
  });

  it('sem coordenadas, da mais recente para a mais antiga', async () => {
    const autor = await criarUsuario();
    const antiga = await sugestao(autor._id, { criadoEm: new Date('2026-01-01') });
    const recente = await sugestao(autor._id, { criadoEm: new Date('2026-03-01') });
    const meio = await sugestao(autor._id, { criadoEm: new Date('2026-02-01') });
    const pagina = await listarSugestoes(autor._id.toString(), FILTRO);

    expect(pagina.itens.map((s) => s.id)).toEqual(
      [recente, meio, antiga].map((s) => s._id.toString()),
    );
    expect(pagina.pagina).toBe(1);
    expect(pagina.limite).toBe(20);
  });

  it('com coordenadas filtra pelo raio padrão e pelo informado', async () => {
    const autor = await criarUsuario();
    const perto = await sugestao(autor._id);
    const aprox5km = await sugestao(autor._id, {
      localizacao: { type: 'Point', coordinates: [CENTRO[0] + 0.045, CENTRO[1]] },
    });
    const ref = { lat: CENTRO[1], lng: CENTRO[0] };
    const padrao = await listarSugestoes(
      autor._id.toString(),
      listarSugestoesQuerySchema.parse(ref),
    );
    const largo = await listarSugestoes(
      autor._id.toString(),
      listarSugestoesQuerySchema.parse({ ...ref, raio: '6000' }),
    );

    expect(padrao.itens.map((s) => s.id)).toEqual([perto._id.toString()]);
    expect(largo.total).toBe(2);
    expect(largo.itens.map((s) => s.id)).toContain(aprox5km._id.toString());
  });

  it('respeita o raio máximo', async () => {
    const autor = await criarUsuario();
    const dentro = await sugestao(autor._id, {
      localizacao: { type: 'Point', coordinates: [CENTRO[0] + 0.15, CENTRO[1]] },
    });
    const fora = await sugestao(autor._id, {
      localizacao: { type: 'Point', coordinates: [CENTRO[0] + 0.4, CENTRO[1]] },
    });
    const filtro = listarSugestoesQuerySchema.parse({
      lat: CENTRO[1],
      lng: CENTRO[0],
      raio: String(RAIO_MAXIMO_METROS * 10),
    });
    const ids = (await listarSugestoes(autor._id.toString(), filtro)).itens.map((s) => s.id);

    expect(ids).toContain(dentro._id.toString());
    expect(ids).not.toContain(fora._id.toString());
  });

  it('rejeita só lat ou só lng com 400', async () => {
    const usuario = await criarUsuario();

    for (const query of ['?lat=-19.9', '?lng=-43.9']) {
      const req = await requisicao({
        url: `${URL_SUGESTOES}${query}`,
        perfil: 'CIDADAO',
        usuarioId: usuario._id.toString(),
      });
      const res = await GET_LISTA(req, contextoDaRota());

      expect(res.status).toBe(400);
      expect((await res.json()).erro.codigo).toBe('VALIDACAO');
    }
  });

  it('anônimo recebe 401', async () => {
    const res = await GET_LISTA(await requisicao({ url: URL_SUGESTOES }), contextoDaRota());

    expect(res.status).toBe(401);
  });
});

describe('detalhe da sugestão', () => {
  it('encontra em qualquer situação, com os apoios', async () => {
    const autor = await criarUsuario();
    const apoiador = await criarUsuario();
    const aprovada = await sugestao(autor._id, { situacao: 'APROVADA' });

    await ApoioSugestao.create({ sugestaoPontoId: aprovada._id, usuarioId: apoiador._id });

    const dto = await buscarSugestao(apoiador._id.toString(), aprovada._id.toString());

    expect(dto.situacao).toBe('APROVADA');
    expect(dto.totalApoios).toBe(1);
    expect(dto.apoiadaPorMim).toBe(true);
  });

  it('404 para id inexistente e para id malformado', async () => {
    const usuario = await criarUsuario();

    for (const id of [new ObjectId('0123456789abcdef01234567').toString(), 'abc', 'x'.repeat(24)]) {
      const req = await requisicao({
        url: `${URL_SUGESTOES}/${id}`,
        perfil: 'CIDADAO',
        usuarioId: usuario._id.toString(),
      });
      const res = await GET_DETALHE(req, contextoDaRota({ id }));

      expect(res.status).toBe(404);
      expect((await res.json()).erro.codigo).toBe('NAO_ENCONTRADO');
    }
  });
});

describe('marca "minha"', () => {
  it('é verdadeira só para o autor, na criação, na lista e no detalhe', async () => {
    const autor = await criarUsuario();
    const outro = await criarUsuario();
    const criada = await criarSugestao(
      { id: autor._id.toString(), perfil: 'CIDADAO' },
      { localizacao: CENTRO, fotoUrl: FOTO, descricao: 'Local bom para um ponto.' },
    );
    const listaAutor = await listarSugestoes(autor._id.toString(), FILTRO);
    const listaOutro = await listarSugestoes(outro._id.toString(), FILTRO);
    const detalheAutor = await buscarSugestao(autor._id.toString(), criada.id);
    const detalheOutro = await buscarSugestao(outro._id.toString(), criada.id);

    expect(criada.minha).toBe(true);
    expect(listaAutor.itens[0]!.minha).toBe(true);
    expect(detalheAutor.minha).toBe(true);
    expect(listaOutro.itens[0]!.minha).toBe(false);
    expect(detalheOutro.minha).toBe(false);
  });
});

describe('privacidade', () => {
  it('a resposta não vaza dados do autor', async () => {
    const autor = await criarUsuario({ nome: 'Fulana Secreta', email: 'secreta@teste.com' });
    const criada = await sugestao(autor._id);
    const leitor = await criarUsuario();
    const pagina = await listarSugestoes(leitor._id.toString(), FILTRO);
    const detalhe = await buscarSugestao(leitor._id.toString(), criada._id.toString());
    const texto = JSON.stringify([pagina, detalhe]);

    expect(texto).not.toContain('Fulana Secreta');
    expect(texto).not.toContain('secreta@teste.com');
    expect(texto).not.toContain(autor.cpf);
    expect(texto).not.toContain(autor._id.toString());
    expect(Object.keys(detalhe).sort()).toEqual(
      [
        'apoiadaPorMim',
        'criadoEm',
        'demandaPopular',
        'descricao',
        'fotoUrl',
        'id',
        'localizacao',
        'minha',
        'situacao',
        'totalApoios',
      ].sort(),
    );
  });
});
