// src/app/api/materiais/route.test.ts
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { encerrarBanco, iniciarBanco, limparBanco } from '@/test/banco';
import { criarTipoMaterial } from '@/test/fabricas';
import { contextoDaRota, requisicao } from '@/test/sessao';
import type { Material } from '@/types/api';
import { GET } from './route';

process.env.JWT_SECRET ??= 'segredo-de-teste-com-mais-de-32-caracteres';

beforeAll(async () => {
  await iniciarBanco();
});

afterEach(async () => {
  await limparBanco();
});

afterAll(async () => {
  await encerrarBanco();
});

describe('GET /api/materiais', () => {
  it('devolve o catálogo em ordem alfabética, sem sessão', async () => {
    await criarTipoMaterial({ nome: 'Vidro' });
    await criarTipoMaterial({ nome: 'Óleo de cozinha' });
    await criarTipoMaterial({ nome: 'Eletrônicos' });

    const resposta = await GET(
      await requisicao({ url: 'http://localhost:3000/api/materiais' }),
      contextoDaRota(),
    );
    const corpo = (await resposta.json()) as Material[];

    expect(resposta.status).toBe(200);
    expect(corpo.map((m) => m.nome)).toEqual(['Eletrônicos', 'Óleo de cozinha', 'Vidro']);
    expect(corpo[0]).toEqual({
      id: expect.any(String),
      nome: 'Eletrônicos',
      corLixeira: 'AZUL',
      instrucoesSeparacao: 'Separe limpo e seco.',
      pontosPorQuilo: 10,
      perigoso: false,
    });
  });
});
