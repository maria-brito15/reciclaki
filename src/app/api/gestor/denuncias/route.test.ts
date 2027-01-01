// src/app/api/gestor/denuncias/route.test.ts
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Denuncia, ObjectId } from '@/models';
import { encerrarBanco, iniciarBanco, limparBanco } from '@/test/banco';
import { criarUsuario } from '@/test/fabricas';
import { contextoDaRota, requisicao } from '@/test/sessao';
import { GET as GET_DETALHE, PATCH } from './[id]/route';
import { GET as GET_LISTA } from './route';

const FOTO = 'https://exemplo.public.blob.vercel-storage.com/prova.jpg';
const URL_LISTA = 'http://localhost:3000/api/gestor/denuncias';
const SEQUENCIA = ['RECEBIDA', 'ENCAMINHADA_REGIONAL', 'EQUIPE_DESIGNADA', 'RESOLVIDA'] as const;

type Situacao = (typeof SEQUENCIA)[number];
type Autor = { perfil: 'CIDADAO' | 'CATADOR' | 'GESTOR'; usuarioId: string };

let numero = 0;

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

async function como(perfil: Autor['perfil'] = 'GESTOR'): Promise<Autor> {
  const usuario = await criarUsuario({ perfil });

  return { perfil, usuarioId: String(usuario._id) };
}

async function denunciaEm(situacao: Situacao = 'RECEBIDA') {
  const dono = await criarUsuario();
  const criada = await Denuncia.create({
    protocolo: `REC-2026-${String(++numero).padStart(5, '0')}`,
    usuarioId: new ObjectId(String(dono._id)),
    localizacao: { type: 'Point', coordinates: [-43.9345, -19.9167] },
    fotoUrl: FOTO,
    descricao: 'Denúncia já existente no banco.',
    situacao,
    historico: SEQUENCIA.slice(0, SEQUENCIA.indexOf(situacao) + 1).map((s, i) => ({
      situacao: s,
      dataHora: new Date(Date.UTC(2026, 0, 1 + i)),
    })),
  });

  return String(criada._id);
}

const lista = async (autor?: Autor, consulta = '') =>
  GET_LISTA(await requisicao({ ...autor, url: `${URL_LISTA}${consulta}` }), contextoDaRota());

const detalhe = async (id: string, autor?: Autor) =>
  GET_DETALHE(await requisicao({ ...autor, url: `${URL_LISTA}/${id}` }), contextoDaRota({ id }));

const atualizar = async (id: string, corpo: unknown, autor?: Autor) =>
  PATCH(
    await requisicao({ ...autor, metodo: 'PATCH', corpo, url: `${URL_LISTA}/${id}` }),
    contextoDaRota({ id }),
  );

describe('acesso', () => {
  it('401 sem sessão (lista, detalhe e PATCH)', async () => {
    const id = await denunciaEm();

    expect((await lista()).status).toBe(401);
    expect((await detalhe(id)).status).toBe(401);
    expect((await atualizar(id, { situacao: 'ENCAMINHADA_REGIONAL' })).status).toBe(401);
  });

  it('403 para CIDADAO e CATADOR (lista, detalhe e PATCH), sem alterar a denúncia', async () => {
    const id = await denunciaEm();

    for (const perfil of ['CIDADAO', 'CATADOR'] as const) {
      const autor = await como(perfil);

      expect((await lista(autor)).status).toBe(403);
      expect((await detalhe(id, autor)).status).toBe(403);
      expect((await atualizar(id, { situacao: 'ENCAMINHADA_REGIONAL' }, autor)).status).toBe(403);
    }

    expect((await (await detalhe(id, await como())).json()).situacao).toBe('RECEBIDA');
  });
});

describe('GET /api/gestor/denuncias', () => {
  it('devolve { itens, pagina, limite, total }', async () => {
    await denunciaEm();
    await denunciaEm('RESOLVIDA');

    const res = await lista(await como());
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json).toMatchObject({ pagina: 1, limite: 20, total: 2 });
    expect(json.itens).toHaveLength(2);
  });

  it('filtra por situação e pagina', async () => {
    for (let i = 0; i < 3; i++) await denunciaEm('RECEBIDA');
    await denunciaEm('EQUIPE_DESIGNADA');

    const gestor = await como();
    const porSituacao = await (await lista(gestor, '?situacao=EQUIPE_DESIGNADA')).json();
    const paginada = await (await lista(gestor, '?pagina=2&limite=3')).json();

    expect(porSituacao.total).toBe(1);
    expect(porSituacao.itens[0].situacao).toBe('EQUIPE_DESIGNADA');
    expect(paginada).toMatchObject({ pagina: 2, limite: 3, total: 4 });
    expect(paginada.itens).toHaveLength(1);
  });

  it('400 VALIDACAO com campos para situação inválida', async () => {
    const res = await lista(await como(), '?situacao=ARQUIVADA');
    const json = await res.json();

    expect(res.status).toBe(400);
    expect(json.erro.codigo).toBe('VALIDACAO');
    expect(json.erro.campos).toHaveProperty('situacao');
  });
});

describe('GET /api/gestor/denuncias/:id', () => {
  it('200 com histórico, localização, foto e usuarioNome', async () => {
    const id = await denunciaEm('ENCAMINHADA_REGIONAL');
    const res = await detalhe(id, await como());
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.historico).toHaveLength(2);
    expect(json.localizacao).toEqual([-43.9345, -19.9167]);
    expect(json.fotoUrl).toBe(FOTO);
    expect(json.usuarioNome).toEqual(expect.any(String));
  });

  it('404 para id inexistente e para id malformado', async () => {
    const gestor = await como();

    expect((await detalhe('d'.repeat(24), gestor)).status).toBe(404);
    expect((await detalhe('abc', gestor)).status).toBe(404);
  });
});

describe('PATCH /api/gestor/denuncias/:id', () => {
  it('avança até RESOLVIDA com a foto na entrada final', async () => {
    const id = await denunciaEm();
    const gestor = await como();

    for (const situacao of SEQUENCIA.slice(1)) {
      const res = await atualizar(
        id,
        { situacao, ...(situacao === 'RESOLVIDA' ? { fotoUrl: FOTO } : {}) },
        gestor,
      );

      expect(res.status).toBe(200);
    }

    const final = await (await detalhe(id, gestor)).json();

    expect(final.historico.map((h: { situacao: string }) => h.situacao)).toEqual([...SEQUENCIA]);
    expect(final.historico.at(-1)).toMatchObject({ situacao: 'RESOLVIDA', fotoUrl: FOTO });
  });

  it('409 TRANSICAO_INVALIDA ao pular etapa, sem mudar o documento', async () => {
    const id = await denunciaEm();
    const gestor = await como();
    const res = await atualizar(id, { situacao: 'EQUIPE_DESIGNADA' }, gestor);

    expect(res.status).toBe(409);
    expect((await res.json()).erro.codigo).toBe('TRANSICAO_INVALIDA');

    const doc = await (await detalhe(id, gestor)).json();

    expect(doc.situacao).toBe('RECEBIDA');
    expect(doc.historico).toHaveLength(1);
  });

  it('409 ao voltar, repetir ou alterar uma RESOLVIDA', async () => {
    const gestor = await como();
    const meio = await denunciaEm('ENCAMINHADA_REGIONAL');
    const resolvida = await denunciaEm('RESOLVIDA');

    expect((await atualizar(meio, { situacao: 'RECEBIDA' }, gestor)).status).toBe(409);
    expect((await atualizar(meio, { situacao: 'ENCAMINHADA_REGIONAL' }, gestor)).status).toBe(409);
    expect((await atualizar(resolvida, { situacao: 'RECEBIDA' }, gestor)).status).toBe(409);
  });

  it('422 FOTO_OBRIGATORIA ao resolver sem foto, sem mudar o documento', async () => {
    const id = await denunciaEm('EQUIPE_DESIGNADA');
    const gestor = await como();
    const res = await atualizar(id, { situacao: 'RESOLVIDA' }, gestor);

    expect(res.status).toBe(422);
    expect((await res.json()).erro.codigo).toBe('FOTO_OBRIGATORIA');
    expect((await (await detalhe(id, gestor)).json()).situacao).toBe('EQUIPE_DESIGNADA');
  });

  it('400 VALIDACAO com campos para fotoUrl não-https, situação inválida e corpo inválido', async () => {
    const id = await denunciaEm('EQUIPE_DESIGNADA');
    const gestor = await como();
    const http = await atualizar(
      id,
      { situacao: 'RESOLVIDA', fotoUrl: 'http://x.com/a.jpg' },
      gestor,
    );
    const invalida = await atualizar(id, { situacao: 'ARQUIVADA' }, gestor);
    const semCorpo = await PATCH(
      await requisicao({ ...gestor, metodo: 'PATCH', url: `${URL_LISTA}/${id}` }),
      contextoDaRota({ id }),
    );

    expect(http.status).toBe(400);
    expect((await http.json()).erro).toMatchObject({
      codigo: 'VALIDACAO',
      campos: { fotoUrl: expect.any(String) },
    });
    expect(invalida.status).toBe(400);
    expect(semCorpo.status).toBe(400);
  });

  it('404 para denúncia inexistente ou id malformado', async () => {
    const gestor = await como();

    expect(
      (await atualizar('e'.repeat(24), { situacao: 'ENCAMINHADA_REGIONAL' }, gestor)).status,
    ).toBe(404);
    expect((await atualizar('abc', { situacao: 'ENCAMINHADA_REGIONAL' }, gestor)).status).toBe(404);
  });

  it('concorrência: duas requisições simultâneas → um 200, um 409 e uma só entrada nova', async () => {
    const id = await denunciaEm();
    const gestor = await como();
    const [a, b] = await Promise.all([
      atualizar(id, { situacao: 'ENCAMINHADA_REGIONAL' }, gestor),
      atualizar(id, { situacao: 'ENCAMINHADA_REGIONAL' }, gestor),
    ]);

    expect([a.status, b.status].sort()).toEqual([200, 409]);
    expect((await (await detalhe(id, gestor)).json()).historico).toHaveLength(2);
  });

  it('painel: depois de resolver, a denúncia continua na lista (sem filtro e com RESOLVIDA)', async () => {
    const id = await denunciaEm('EQUIPE_DESIGNADA');
    const gestor = await como();

    expect((await atualizar(id, { situacao: 'RESOLVIDA', fotoUrl: FOTO }, gestor)).status).toBe(
      200,
    );

    const todas = await (await lista(gestor)).json();
    const resolvidas = await (await lista(gestor, '?situacao=RESOLVIDA')).json();

    expect(todas.itens.map((i: { id: string }) => i.id)).toContain(id);
    expect(resolvidas.itens.map((i: { id: string }) => i.id)).toEqual([id]);
  });
});
