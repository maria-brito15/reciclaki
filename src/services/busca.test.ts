// src/services/busca.test.ts
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { ObjectId, type ITipoMaterial } from '@/models';
import { encerrarBanco, iniciarBanco, limparBanco } from '@/test/banco';
import { criarPontoColeta, criarTipoMaterial } from '@/test/fabricas';
import { buscaPorMaterial } from './busca';

const oid = (material: ITipoMaterial) => new ObjectId(String(material._id));

const SERRA: [number, number] = [-43.9496, -19.9556];
const CENTRO: [number, number] = [-43.9345, -19.9167];

async function criarCatalogo() {
  const pilhas = await criarTipoMaterial({
    nome: 'Pilhas e baterias',
    corLixeira: 'LARANJA',
    perigoso: true,
    palavrasChave: ['pilha', 'bateria'],
  });
  const papel = await criarTipoMaterial({
    nome: 'Papel e papelão',
    corLixeira: 'AZUL',
    palavrasChave: ['jornal', 'caixa'],
  });
  const plastico = await criarTipoMaterial({
    nome: 'Plástico',
    corLixeira: 'VERMELHA',
    palavrasChave: ['garrafa pet'],
  });

  return { pilhas, papel, plastico };
}

async function nomesDosPontos(material: string): Promise<string[]> {
  const [resultado] = await buscaPorMaterial({ material });

  return resultado?.pontos.map((p) => p.nome) ?? [];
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

describe('buscaPorMaterial: texto', () => {
  it('ignora maiúsculas, acentos e plural, no nome e nas palavrasChave', async () => {
    const { pilhas, papel } = await criarCatalogo();

    await criarPontoColeta([oid(pilhas)], { nome: 'Ponto de pilha', aceitaPerigosos: true });
    await criarPontoColeta([oid(papel)], { nome: 'Ponto de papel' });

    for (const material of ['PILHA', 'pilhas', 'Bateria']) {
      expect(await nomesDosPontos(material), material).toEqual(['Ponto de pilha']);
    }

    for (const material of ['papelao', 'PAPELÕES', 'jornais', 'caixas']) {
      expect(await nomesDosPontos(material), material).toEqual(['Ponto de papel']);
    }
  });

  it('sem correspondência no catálogo, devolve lista vazia', async () => {
    await criarCatalogo();

    expect(await buscaPorMaterial({ material: 'xyzabc' })).toEqual([]);
    expect(await buscaPorMaterial({ material: 'de' })).toEqual([]);
  });

  it('busca que acha vários materiais devolve cada um com seus pontos', async () => {
    const { plastico } = await criarCatalogo();

    await criarTipoMaterial({ nome: 'Garrafa retornável', palavrasChave: ['garrafa'] });
    await criarPontoColeta([oid(plastico)], { nome: 'Ponto de plástico' });

    const resultado = await buscaPorMaterial({ material: 'garrafa' });

    expect(resultado.map((m) => m.nome)).toEqual(['Garrafa retornável', 'Plástico']);
    expect(resultado[0]!.pontos).toEqual([]);
    expect(resultado[1]!.pontos.map((p) => p.nome)).toEqual(['Ponto de plástico']);
  });
});

describe('buscaPorMaterial: id do catálogo', () => {
  it('aceita o id de um material escolhido na lista', async () => {
    const { papel } = await criarCatalogo();

    await criarTipoMaterial({ nome: 'Papel de parede' });
    await criarPontoColeta([oid(papel)], { nome: 'Ponto de papel' });

    const resultado = await buscaPorMaterial({ material: String(papel._id) });

    expect(resultado.map((m) => m.nome)).toEqual(['Papel e papelão']);
    expect(resultado[0]!.pontos.map((p) => p.nome)).toEqual(['Ponto de papel']);
  });
});

describe('buscaPorMaterial: só pontos que aceitam o material', () => {
  it('nunca devolve ponto INATIVO e devolve o ATIVO', async () => {
    const { papel } = await criarCatalogo();

    await criarPontoColeta([oid(papel)], { nome: 'Ativo' });
    await criarPontoColeta([oid(papel)], { nome: 'Inativo', situacao: 'INATIVO' });

    expect(await nomesDosPontos('papel')).toEqual(['Ativo']);
  });

  it('material sem ponto ativo volta com pontos vazio', async () => {
    const { plastico } = await criarCatalogo();

    await criarPontoColeta([oid(plastico)], { nome: 'Só inativo', situacao: 'INATIVO' });

    const resultado = await buscaPorMaterial({ material: 'plastico' });

    expect(resultado.map((m) => m.nome)).toEqual(['Plástico']);
    expect(resultado[0]!.pontos).toEqual([]);
  });

  it('não recomenda ponto ativo que não aceita o material', async () => {
    const { papel, plastico } = await criarCatalogo();

    await criarPontoColeta([oid(plastico)], { nome: 'Só plástico' });
    await criarPontoColeta([oid(papel)], { nome: 'Só papel' });

    expect(await nomesDosPontos('papel')).toEqual(['Só papel']);
  });

  it('material perigoso só em ponto que aceita perigosos', async () => {
    const { pilhas } = await criarCatalogo();

    await criarPontoColeta([oid(pilhas)], { nome: 'Sem perigosos', aceitaPerigosos: false });
    await criarPontoColeta([oid(pilhas)], { nome: 'Com perigosos', aceitaPerigosos: true });

    expect(await nomesDosPontos('pilha')).toEqual(['Com perigosos']);
  });
});

describe('buscaPorMaterial: ordenação', () => {
  it('com lat/lng, ordena do mais perto e informa a distância', async () => {
    const { papel } = await criarCatalogo();

    await criarPontoColeta([oid(papel)], {
      nome: 'Serra',
      localizacao: { type: 'Point', coordinates: SERRA },
    });
    await criarPontoColeta([oid(papel)], {
      nome: 'Centro',
      localizacao: { type: 'Point', coordinates: CENTRO },
    });

    const [naSerra] = await buscaPorMaterial({ material: 'papel', lat: SERRA[1], lng: SERRA[0] });
    const [noCentro] = await buscaPorMaterial({
      material: 'papel',
      lat: CENTRO[1],
      lng: CENTRO[0],
    });

    expect(naSerra!.pontos.map((p) => p.nome)).toEqual(['Serra', 'Centro']);
    expect(naSerra!.pontos[0]!.distanciaMetros).toBe(0);
    expect(naSerra!.pontos[1]!.distanciaMetros).toBeGreaterThan(0);
    expect(noCentro!.pontos.map((p) => p.nome)).toEqual(['Centro', 'Serra']);
  });

  it('sem coordenadas, ordem alfabética e sem distância', async () => {
    const { papel } = await criarCatalogo();

    await criarPontoColeta([oid(papel)], { nome: 'Zeta' });
    await criarPontoColeta([oid(papel)], { nome: 'Álamo' });
    await criarPontoColeta([oid(papel)], { nome: 'Beta' });

    const [resultado] = await buscaPorMaterial({ material: 'papel' });

    expect(resultado!.pontos.map((p) => p.nome)).toEqual(['Álamo', 'Beta', 'Zeta']);
    expect(resultado!.pontos[0]).not.toHaveProperty('distanciaMetros');
  });
});
