// src/app/api/sugestoes/route.test.ts
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { encerrarBanco, iniciarBanco, limparBanco } from '@/test/banco';
import { criarUsuario } from '@/test/fabricas';
import { contextoDaRota, requisicao } from '@/test/sessao';
import { GET as GET_ID } from './[id]/route';
import { GET, POST } from './route';

const CORPO = {
  localizacao: [-43.9345, -19.9167],
  fotoUrl: 'https://exemplo.public.blob.vercel-storage.com/foto.jpg',
  descricao: 'Esquina movimentada sem ponto de coleta.',
};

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

describe('/api/sugestoes', () => {
  it('401 sem login', async () => {
    const res = await GET(await requisicao(), contextoDaRota());

    expect(res.status).toBe(401);
  });

  it('GESTOR não cria sugestão (403)', async () => {
    const gestor = await criarUsuario({ perfil: 'GESTOR' });
    const res = await POST(
      await requisicao({
        metodo: 'POST',
        corpo: CORPO,
        perfil: 'GESTOR',
        usuarioId: gestor._id.toString(),
      }),
      contextoDaRota(),
    );

    expect(res.status).toBe(403);
  });

  it('400 sem foto ou descrição', async () => {
    const u = await criarUsuario();
    const res = await POST(
      await requisicao({
        metodo: 'POST',
        corpo: { localizacao: CORPO.localizacao },
        perfil: 'CIDADAO',
        usuarioId: u._id.toString(),
      }),
      contextoDaRota(),
    );
    const json = await res.json();

    expect(res.status).toBe(400);
    expect(json.erro.campos).toHaveProperty('fotoUrl');
    expect(json.erro.campos).toHaveProperty('descricao');
  });

  it('cidadão cria (201), lista e abre o detalhe', async () => {
    const u = await criarUsuario();
    const id = u._id.toString();
    const criada = await POST(
      await requisicao({ metodo: 'POST', corpo: CORPO, perfil: 'CIDADAO', usuarioId: id }),
      contextoDaRota(),
    );

    expect(criada.status).toBe(201);

    const sugestao = await criada.json();

    expect(sugestao.situacao).toBe('EM_ANALISE');
    expect(sugestao.demandaPopular).toBe(false);

    const lista = await GET(
      await requisicao({ perfil: 'CIDADAO', usuarioId: id }),
      contextoDaRota(),
    );

    expect((await lista.json()).itens).toHaveLength(1);

    const detalhe = await GET_ID(
      await requisicao({ perfil: 'CIDADAO', usuarioId: id }),
      contextoDaRota({ id: sugestao.id }),
    );

    expect(detalhe.status).toBe(200);
  });

  it('404 para id malformado', async () => {
    const u = await criarUsuario();
    const res = await GET_ID(
      await requisicao({ perfil: 'CIDADAO', usuarioId: u._id.toString() }),
      contextoDaRota({ id: 'abc' }),
    );

    expect(res.status).toBe(404);
  });
});
