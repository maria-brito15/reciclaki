import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { encerrarBanco, iniciarBanco, limparBanco } from '@/test/banco';
import { restheart } from './restheart';

beforeAll(async () => {
  await iniciarBanco();
});
afterAll(encerrarBanco);
beforeEach(limparBanco);

describe('listarTodos', () => {
  it('devolve todos os documentos quando eles passam de uma página, sem repetir', async () => {
    for (let i = 0; i < 5; i++) await restheart.criar('apoiosSugestoes', { usuarioId: `u${i}` });

    const documentos = await restheart.listarTodos('apoiosSugestoes', {}, 2);

    expect(new Set(documentos.map((d) => d.usuarioId)).size).toBe(5);
    expect(documentos).toHaveLength(5);
  });

  it('aplica o filtro', async () => {
    for (let i = 0; i < 3; i++) await restheart.criar('apoiosSugestoes', { usuarioId: `u${i}` });

    expect(
      await restheart.listarTodos('apoiosSugestoes', { filtro: { usuarioId: 'u1' } }, 2),
    ).toHaveLength(1);
  });
});
