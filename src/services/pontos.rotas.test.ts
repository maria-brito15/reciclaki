// src/services/pontos.rotas.test.ts
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { GET as GET_MATERIAIS } from '@/app/api/materiais/route';
import { GET as GET_PONTO, PATCH as PATCH_PONTO } from '@/app/api/pontos/[id]/route';
import { GET as GET_PONTOS, POST as POST_PONTO } from '@/app/api/pontos/route';
import { CENTRO_BH } from '@/lib/geo';
import type { Perfil } from '@/lib/perfis';
import { restheart } from '@/lib/restheart';
import { encerrarBanco, iniciarBanco, limparBanco } from '@/test/banco';
import { criarPontoColeta, criarTipoMaterial, criarUsuario } from '@/test/fabricas';
import { contextoDaRota, requisicao } from '@/test/sessao';
import type { Ponto } from '@/types/api';

beforeAll(async () => {
  process.env.JWT_SECRET = 'segredo-de-teste-com-mais-de-32-caracteres';
  await iniciarBanco();
});
afterAll(encerrarBanco);
beforeEach(limparBanco);

const URL_PONTOS = 'http://localhost:3000/api/pontos';
const ENDERECO = {
  logradouro: 'Rua da Reciclagem',
  numero: '100',
  bairro: 'Centro',
  cidade: 'Belo Horizonte',
  estado: 'MG',
  cep: '30110-000',
};

async function sessaoDe(perfil: Perfil | null) {
  const usuario = perfil ? await criarUsuario({ perfil }) : null;

  return { perfil: perfil ?? undefined, usuarioId: usuario ? String(usuario._id) : undefined };
}

async function listar(perfil: Perfil | null, consulta = '') {
  const req = await requisicao({ url: `${URL_PONTOS}${consulta}`, ...(await sessaoDe(perfil)) });

  return GET_PONTOS(req, contextoDaRota());
}

async function criar(perfil: Perfil | null, corpo: unknown) {
  const req = await requisicao({
    metodo: 'POST',
    url: URL_PONTOS,
    corpo,
    ...(await sessaoDe(perfil)),
  });

  return POST_PONTO(req, contextoDaRota());
}

async function obter(perfil: Perfil | null, id: string) {
  const req = await requisicao({ url: `${URL_PONTOS}/${id}`, ...(await sessaoDe(perfil)) });

  return GET_PONTO(req, contextoDaRota({ id }));
}

async function editar(perfil: Perfil | null, id: string, corpo: unknown) {
  const req = await requisicao({
    metodo: 'PATCH',
    url: `${URL_PONTOS}/${id}`,
    corpo,
    ...(await sessaoDe(perfil)),
  });

  return PATCH_PONTO(req, contextoDaRota({ id }));
}

async function corpoValido() {
  const papel = await criarTipoMaterial({ nome: 'Papel' });

  return {
    nome: 'Ecoponto Savassi',
    endereco: ENDERECO,
    telefone: '(31) 3000-1000',
    localizacao: [CENTRO_BH.lng, CENTRO_BH.lat],
    horarioFuncionamento: [{ diasSemana: ['SEG'], horaInicio: '08:00', horaFim: '17:00' }],
    capacidadeMaximaKg: 800,
    materiaisAceitos: [{ tipoMaterialId: String(papel._id), capacidadeMaximaKg: 200 }],
  };
}

describe('GET /api/pontos', () => {
  it('é público: anônimo recebe 200 com a lista de pontos ATIVO', async () => {
    const papel = await criarTipoMaterial();

    await criarPontoColeta([papel._id], { nome: 'Ativo' });
    await criarPontoColeta([papel._id], { nome: 'Inativo', situacao: 'INATIVO' });

    const res = await listar(null);
    const pontos = (await res.json()) as Ponto[];

    expect(res.status).toBe(200);
    expect(pontos.map((p) => p.nome)).toEqual(['Ativo']);
  });

  it('?situacao=ATIVO (usado pelo formulário de descarte) devolve o array de pontos', async () => {
    const papel = await criarTipoMaterial();

    await criarPontoColeta([papel._id]);

    const pontos = (await (await listar('CIDADAO', '?situacao=ATIVO')).json()) as Ponto[];

    expect(Array.isArray(pontos)).toBe(true);
    expect(pontos[0]!.materiaisAceitos[0]!.tipoMaterialId).toBe(String(papel._id));
  });

  it('cidadão e catador não veem INATIVO nem capacidade/acumulado, mesmo pedindo', async () => {
    const papel = await criarTipoMaterial();

    await criarPontoColeta([papel._id], { nome: 'Ativo' });
    await criarPontoColeta([papel._id], { nome: 'Inativo', situacao: 'INATIVO' });

    for (const perfil of ['CIDADAO', 'CATADOR'] as const) {
      const texto = await (await listar(perfil, '?situacao=TODOS')).text();

      expect(texto).toContain('Ativo');
      expect(texto).not.toContain('Inativo');
      expect(texto).not.toContain('capacidadeMaximaKg');
      expect(texto).not.toContain('acumuladoKg');
    }
  });

  it('GESTOR vê capacidade, acumulado e, com ?situacao=TODOS, os inativos', async () => {
    const papel = await criarTipoMaterial();

    await criarPontoColeta([papel._id], { nome: 'Ativo' });
    await criarPontoColeta([papel._id], { nome: 'Inativo', situacao: 'INATIVO' });

    const pontos = (await (await listar('GESTOR', '?situacao=todas')).json()) as Ponto[];

    expect(pontos.map((p) => p.nome)).toEqual(['Ativo', 'Inativo']);
    expect(pontos[0]!.capacidadeMaximaKg).toBe(500);
    expect(pontos[0]!.materiaisAceitos[0]).toMatchObject({ acumuladoKg: 0 });
  });

  it('com lat/lng devolve a distância; parâmetros inválidos → 400', async () => {
    const papel = await criarTipoMaterial();

    await criarPontoColeta([papel._id]);

    const ok = await listar(null, `?lat=${CENTRO_BH.lat}&lng=${CENTRO_BH.lng}`);
    const [ponto] = (await ok.json()) as Ponto[];

    expect(ok.status).toBe(200);
    expect(ponto!.distanciaMetros).toBeLessThan(5);

    for (const consulta of [
      '?lat=abc&lng=1',
      '?lat=10',
      '?lat=95&lng=0',
      '?raio=-1&lat=1&lng=1',
      '?situacao=X',
    ]) {
      const res = await listar(null, consulta);

      expect(res.status, consulta).toBe(400);
      expect((await res.json()).erro.codigo).toBe('VALIDACAO');
    }
  });

  it('sem pontos → 200 com lista vazia', async () => {
    const res = await listar(null);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual([]);
  });
});

describe('POST /api/pontos', () => {
  it('GESTOR cria → 201 com o ponto (visão do gestor)', async () => {
    const res = await criar('GESTOR', await corpoValido());
    const ponto = (await res.json()) as Ponto;

    expect(res.status).toBe(201);
    expect(ponto).toMatchObject({
      nome: 'Ecoponto Savassi',
      situacao: 'ATIVO',
      capacidadeMaximaKg: 800,
    });
    expect(ponto.materiaisAceitos[0]).toMatchObject({ nome: 'Papel', acumuladoKg: 0 });
  });

  it.each<Perfil>(['CIDADAO', 'CATADOR'])('%s → 403 e nada é criado', async (perfil) => {
    const res = await criar(perfil, await corpoValido());

    expect(res.status).toBe(403);
    expect(await restheart.listarFiltrado('pontosColeta')).toHaveLength(0);
  });

  it('anônimo → 401', async () => {
    const res = await criar(null, await corpoValido());

    expect(res.status).toBe(401);
    expect(await restheart.listarFiltrado('pontosColeta')).toHaveLength(0);
  });

  it('corpo inválido → 400 com mensagem por campo', async () => {
    const corpo = await corpoValido();
    const res = await criar('GESTOR', {
      ...corpo,
      nome: '',
      capacidadeMaximaKg: 0,
      horarioFuncionamento: [{ diasSemana: ['SEG'], horaInicio: '18:00', horaFim: '08:00' }],
      materiaisAceitos: [
        { ...corpo.materiaisAceitos[0]!, capacidadeMaximaKg: -1 },
        corpo.materiaisAceitos[0]!,
      ],
    });
    const { erro } = await res.json();

    expect(res.status).toBe(400);
    expect(erro.codigo).toBe('VALIDACAO');
    expect(erro.campos).toMatchObject({
      nome: 'Informe o nome do ponto.',
      capacidadeMaximaKg: 'A capacidade deve ser maior que 0.',
      'horarioFuncionamento.0.horaFim': 'O horário de início deve ser antes do fim.',
      'materiaisAceitos.0.capacidadeMaximaKg': 'A capacidade deve ser maior que 0.',
      'materiaisAceitos.1.tipoMaterialId': 'Este material já foi informado.',
    });
    expect(await restheart.listarFiltrado('pontosColeta')).toHaveLength(0);
  });
});

describe('GET /api/pontos/:id', () => {
  it('é público para ponto ATIVO, sem capacidade nem acumulado', async () => {
    const papel = await criarTipoMaterial();
    const ponto = await criarPontoColeta([papel._id], { nome: 'Savassi' });
    const res = await obter(null, String(ponto._id));
    const texto = await res.text();

    expect(res.status).toBe(200);
    expect(texto).toContain('Savassi');
    expect(texto).not.toContain('capacidadeMaximaKg');
    expect(texto).not.toContain('acumuladoKg');
  });

  it('INATIVO: 404 para anônimo e cidadão, 200 para o gestor', async () => {
    const papel = await criarTipoMaterial();
    const ponto = await criarPontoColeta([papel._id], { situacao: 'INATIVO' });

    expect((await obter(null, String(ponto._id))).status).toBe(404);
    expect((await obter('CIDADAO', String(ponto._id))).status).toBe(404);

    const gestor = await obter('GESTOR', String(ponto._id));

    expect(gestor.status).toBe(200);
    expect(((await gestor.json()) as Ponto).capacidadeMaximaKg).toBe(500);
  });

  it('inexistente ou malformado → 404', async () => {
    expect((await obter(null, '665f0000000000000000ffff')).status).toBe(404);
    expect((await obter(null, 'qualquer-coisa')).status).toBe(404);
  });
});

describe('PATCH /api/pontos/:id', () => {
  it('GESTOR edita → 200; acumuladoKg do corpo é ignorado', async () => {
    const papel = await criarTipoMaterial();
    const ponto = await criarPontoColeta([papel._id], {
      materiaisAceitos: [{ tipoMaterialId: papel._id, capacidadeMaximaKg: 100, acumuladoKg: 25 }],
    });
    const res = await editar('GESTOR', String(ponto._id), {
      nome: 'Renomeado',
      acumuladoKg: 0,
      materiaisAceitos: [
        { tipoMaterialId: String(papel._id), capacidadeMaximaKg: 300, acumuladoKg: 0 },
      ],
    });
    const editado = (await res.json()) as Ponto;

    expect(res.status).toBe(200);
    expect(editado.nome).toBe('Renomeado');
    expect(editado.materiaisAceitos[0]).toMatchObject({ capacidadeMaximaKg: 300, acumuladoKg: 25 });
  });

  it('GESTOR inativa o ponto', async () => {
    const papel = await criarTipoMaterial();
    const ponto = await criarPontoColeta([papel._id]);
    const res = await editar('GESTOR', String(ponto._id), { situacao: 'INATIVO' });

    expect(res.status).toBe(200);
    expect(((await res.json()) as Ponto).situacao).toBe('INATIVO');
    expect((await obter(null, String(ponto._id))).status).toBe(404);
  });

  it.each<Perfil>(['CIDADAO', 'CATADOR'])('%s → 403 e o ponto não muda', async (perfil) => {
    const papel = await criarTipoMaterial();
    const ponto = await criarPontoColeta([papel._id], { nome: 'Original' });
    const res = await editar(perfil, String(ponto._id), { nome: 'Invasor' });

    expect(res.status).toBe(403);
    expect((await restheart.obter('pontosColeta', String(ponto._id)))!.nome).toBe('Original');
  });

  it('anônimo → 401', async () => {
    const papel = await criarTipoMaterial();
    const ponto = await criarPontoColeta([papel._id]);

    expect((await editar(null, String(ponto._id), { nome: 'x' })).status).toBe(401);
  });

  it('corpo vazio ou inválido → 400; inexistente → 404', async () => {
    const papel = await criarTipoMaterial();
    const ponto = await criarPontoColeta([papel._id]);
    const vazio = await editar('GESTOR', String(ponto._id), {});
    const invalido = await editar('GESTOR', String(ponto._id), { capacidadeMaximaKg: -3 });
    const inexistente = await editar('GESTOR', '665f0000000000000000ffff', { nome: 'x' });

    expect(vazio.status).toBe(400);
    expect(invalido.status).toBe(400);
    expect((await invalido.json()).erro.campos.capacidadeMaximaKg).toBe(
      'A capacidade deve ser maior que 0.',
    );
    expect(inexistente.status).toBe(404);
  });
});

describe('GET /api/materiais', () => {
  it('devolve o catálogo, inclusive para anônimo', async () => {
    await criarTipoMaterial({ nome: 'Vidro' });

    const req = await requisicao({ url: 'http://localhost:3000/api/materiais' });
    const res = await GET_MATERIAIS(req, contextoDaRota());

    expect(res.status).toBe(200);
    expect(((await res.json()) as { nome: string }[]).map((m) => m.nome)).toEqual(['Vidro']);
  });
});
