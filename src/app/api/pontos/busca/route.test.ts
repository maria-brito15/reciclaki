// src/app/api/pontos/busca/route.test.ts
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { ObjectId, type ITipoMaterial } from '@/models';
import { encerrarBanco, iniciarBanco, limparBanco } from '@/test/banco';
import { criarPontoColeta, criarTipoMaterial } from '@/test/fabricas';
import { contextoDaRota, requisicao } from '@/test/sessao';
import type { ErroApi, MaterialComPontos } from '@/types/api';
import { GET } from './route';

process.env.JWT_SECRET ??= 'segredo-de-teste-com-mais-de-32-caracteres';

const oid = (material: ITipoMaterial) => new ObjectId(String(material._id));

async function buscar(parametros: Record<string, string>) {
  const url = new URL('http://localhost:3000/api/pontos/busca');

  for (const [chave, valor] of Object.entries(parametros)) url.searchParams.set(chave, valor);

  const resposta = await GET(await requisicao({ url: url.toString() }), contextoDaRota());

  return { status: resposta.status, corpo: (await resposta.json()) as unknown };
}

beforeAll(async () => {
  await iniciarBanco();
});

afterEach(async () => {
  await limparBanco();
});

afterAll(async () => {
  await encerrarBanco();
});

describe('GET /api/pontos/busca', () => {
  it('200 sem sessão, no formato MaterialComPontos[], com distância quando há lat/lng', async () => {
    const pilhas = await criarTipoMaterial({
      nome: 'Pilhas e baterias',
      corLixeira: 'LARANJA',
      perigoso: true,
      palavrasChave: ['pilha'],
    });

    await criarPontoColeta([oid(pilhas)], { nome: 'Ecoponto', aceitaPerigosos: true });

    const { status, corpo } = await buscar({ material: 'Pilhas', lat: '-19.9', lng: '-43.9' });
    const [material] = corpo as MaterialComPontos[];

    expect(status).toBe(200);
    expect(material).toMatchObject({
      nome: 'Pilhas e baterias',
      corLixeira: 'LARANJA',
      perigoso: true,
    });
    expect(material!.pontos).toHaveLength(1);
    expect(material!.pontos[0]).toMatchObject({ nome: 'Ecoponto', situacao: 'ATIVO' });
    expect(material!.pontos[0]!.distanciaMetros).toEqual(expect.any(Number));
    expect(material!.pontos[0]).not.toHaveProperty('capacidadeMaximaKg');
  });

  it('200 com lista vazia quando nada corresponde', async () => {
    await criarTipoMaterial({ nome: 'Vidro' });

    const { status, corpo } = await buscar({ material: 'xyzabc' });

    expect(status).toBe(200);
    expect(corpo).toEqual([]);
  });

  it('devolve só pontos ATIVO, e material sem ponto ativo com pontos vazio', async () => {
    const plastico = await criarTipoMaterial({ nome: 'Plástico' });

    await criarPontoColeta([oid(plastico)], { nome: 'Barreiro', situacao: 'INATIVO' });

    const { status, corpo } = await buscar({ material: 'plastico' });

    expect(status).toBe(200);
    expect(corpo).toMatchObject([{ nome: 'Plástico', pontos: [] }]);
  });

  it('busca pelo id do material escolhido no catálogo', async () => {
    const papel = await criarTipoMaterial({ nome: 'Papel e papelão' });

    await criarTipoMaterial({ nome: 'Papel de parede' });
    await criarPontoColeta([oid(papel)], { nome: 'Ponto de papel' });

    const { corpo } = await buscar({ material: String(papel._id) });
    const resultado = corpo as MaterialComPontos[];

    expect(resultado.map((m) => m.nome)).toEqual(['Papel e papelão']);
    expect(resultado[0]!.pontos.map((p) => p.nome)).toEqual(['Ponto de papel']);
  });

  it('400 sem material', async () => {
    const semParametro = await buscar({});
    const emBranco = await buscar({ material: '  ' });

    for (const { status, corpo } of [semParametro, emBranco]) {
      expect(status).toBe(400);
      expect((corpo as ErroApi).erro.codigo).toBe('VALIDACAO');
      expect((corpo as ErroApi).erro.campos).toHaveProperty('material');
    }
  });

  it('400 com lat sem lng, lng sem lat ou coordenada fora do intervalo', async () => {
    const casos: Record<string, string>[] = [
      { material: 'pilha', lat: '-19.9' },
      { material: 'pilha', lng: '-43.9' },
      { material: 'pilha', lat: 'abc', lng: '-43.9' },
      { material: 'pilha', lat: '-91', lng: '-43.9' },
      { material: 'pilha', lat: '-19.9', lng: '181' },
    ];

    for (const caso of casos) {
      const { status, corpo } = await buscar(caso);

      expect(status, JSON.stringify(caso)).toBe(400);
      expect((corpo as ErroApi).erro.codigo).toBe('VALIDACAO');
    }
  });

  it('400 com material de mais de 100 caracteres', async () => {
    const { status, corpo } = await buscar({ material: 'a'.repeat(101) });

    expect(status).toBe(400);
    expect((corpo as ErroApi).erro.campos).toHaveProperty('material');
  });
});
