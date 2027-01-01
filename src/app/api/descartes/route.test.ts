// src/app/api/descartes/route.test.ts
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { Descarte } from '@/models';
import { encerrarBanco, iniciarBanco, limparBanco } from '@/test/banco';
import { criarPontoColeta, criarTipoMaterial, criarUsuario } from '@/test/fabricas';
import { contextoDaRota, requisicao } from '@/test/sessao';
import type { DescarteCriado, ErroApi } from '@/types/api';
import { POST } from './route';

const URL_ROTA = 'http://localhost:3000/api/descartes';

process.env.JWT_SECRET ??= 'segredo-de-teste-com-mais-de-32-caracteres';

async function corpoValido() {
  const papel = await criarTipoMaterial({ nome: 'Papel e papelão', pontosPorQuilo: 2 });
  const ponto = await criarPontoColeta([papel._id]);

  return {
    pontoColetaId: ponto._id.toString(),
    itens: [{ tipoMaterialId: papel._id.toString(), pesoKg: 4.5 }],
  };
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

describe('POST /api/descartes', () => {
  it('201 para cidadão, no formato DescarteCriado', async () => {
    const cidadao = await criarUsuario({ perfil: 'CIDADAO' });
    const req = await requisicao({
      metodo: 'POST',
      url: URL_ROTA,
      perfil: 'CIDADAO',
      usuarioId: cidadao._id.toString(),
      corpo: await corpoValido(),
    });
    const resposta = await POST(req, contextoDaRota());
    const corpo = (await resposta.json()) as DescarteCriado;

    expect(resposta.status).toBe(201);
    expect(corpo.pontosGerados).toBe(9);
    expect(corpo.saldoPontos).toBe(9);
    expect(corpo.descarte).toMatchObject({ situacao: 'REALIZADO', pontosGerados: 9 });
    expect(corpo.descarte.itens[0]).toMatchObject({ nome: 'Papel e papelão', pesoKg: 4.5 });
  });

  it('400 VALIDACAO com o campo quando o peso é 0', async () => {
    const cidadao = await criarUsuario({ perfil: 'CIDADAO' });
    const corpo = await corpoValido();

    corpo.itens[0]!.pesoKg = 0;

    const resposta = await POST(
      await requisicao({
        metodo: 'POST',
        url: URL_ROTA,
        perfil: 'CIDADAO',
        usuarioId: cidadao._id.toString(),
        corpo,
      }),
      contextoDaRota(),
    );
    const { erro } = (await resposta.json()) as ErroApi;

    expect(resposta.status).toBe(400);
    expect(erro.codigo).toBe('VALIDACAO');
    expect(erro.campos).toHaveProperty(['itens.0.pesoKg']);
  });

  it('422 FOTO_OBRIGATORIA para catador sem foto', async () => {
    const catador = await criarUsuario({ perfil: 'CATADOR' });
    const resposta = await POST(
      await requisicao({
        metodo: 'POST',
        url: URL_ROTA,
        perfil: 'CATADOR',
        usuarioId: catador._id.toString(),
        corpo: await corpoValido(),
      }),
      contextoDaRota(),
    );

    expect(resposta.status).toBe(422);
    expect(((await resposta.json()) as ErroApi).erro.codigo).toBe('FOTO_OBRIGATORIA');
  });

  it('403 PERFIL_NAO_PERMITIDO para gestor', async () => {
    const gestor = await criarUsuario({ perfil: 'GESTOR' });
    const resposta = await POST(
      await requisicao({
        metodo: 'POST',
        url: URL_ROTA,
        perfil: 'GESTOR',
        usuarioId: gestor._id.toString(),
        corpo: await corpoValido(),
      }),
      contextoDaRota(),
    );

    expect(resposta.status).toBe(403);
    expect(((await resposta.json()) as ErroApi).erro.codigo).toBe('PERFIL_NAO_PERMITIDO');
    expect(await Descarte.listar()).toHaveLength(0);
  });

  it('401 NAO_AUTENTICADO para anônimo', async () => {
    const resposta = await POST(
      await requisicao({ metodo: 'POST', url: URL_ROTA, corpo: await corpoValido() }),
      contextoDaRota(),
    );

    expect(resposta.status).toBe(401);
    expect(((await resposta.json()) as ErroApi).erro.codigo).toBe('NAO_AUTENTICADO');
  });
});
