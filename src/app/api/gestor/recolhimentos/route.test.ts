// src/app/api/gestor/recolhimentos/route.test.ts
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { PontoColeta, Recolhimento } from '@/models';
import { encerrarBanco, iniciarBanco, limparBanco } from '@/test/banco';
import {
  criarOrganizacao,
  criarPontoColeta,
  criarTipoMaterial,
  criarUsuario,
} from '@/test/fabricas';
import { contextoDaRota, requisicao } from '@/test/sessao';
import { GET as getOcupacao } from '../pontos/ocupacao/route';
import { GET, POST } from './route';

process.env.JWT_SECRET ??= 'segredo-de-teste-com-mais-de-32-caracteres';

const URL_RECOLHIMENTOS = 'http://localhost:3000/api/gestor/recolhimentos';
const URL_OCUPACAO = 'http://localhost:3000/api/gestor/pontos/ocupacao';

beforeAll(async () => {
  await iniciarBanco();
});

afterEach(async () => {
  await limparBanco();
});

afterAll(async () => {
  await encerrarBanco();
});

async function cenario() {
  const gestor = await criarUsuario({ perfil: 'GESTOR' });
  const cidadao = await criarUsuario({ perfil: 'CIDADAO' });
  const papel = await criarTipoMaterial({ nome: 'Papel' });
  const organizacao = await criarOrganizacao([papel._id]);
  const ponto = await criarPontoColeta([], {
    materiaisAceitos: [{ tipoMaterialId: papel._id, capacidadeMaximaKg: 100, acumuladoKg: 90 }],
  });
  const corpo = {
    pontoColetaId: String(ponto._id),
    organizacaoId: String(organizacao._id),
    itens: [{ tipoMaterialId: String(papel._id), pesoKg: 10 }],
  };

  return { gestor, cidadao, papel, ponto, corpo };
}

describe('POST /api/gestor/recolhimentos', () => {
  it('201 para GESTOR e abate o acumulado', async () => {
    const { gestor, ponto, corpo } = await cenario();
    const req = await requisicao({
      metodo: 'POST',
      url: URL_RECOLHIMENTOS,
      perfil: 'GESTOR',
      usuarioId: String(gestor._id),
      corpo: { ...corpo, pesoTotalKg: 10 },
    });

    const resposta = await POST(req, contextoDaRota());
    const json = await resposta.json();

    expect(resposta.status).toBe(201);
    expect(json.pesoTotalKg).toBe(10);

    const atualizado = await PontoColeta.obterPorId(String(ponto._id));

    expect(atualizado!.materiaisAceitos[0]!.acumuladoKg).toBe(80);
  });

  it('401 sem sessão e 403 para perfil diferente de GESTOR', async () => {
    const { cidadao, corpo } = await cenario();

    const semSessao = await POST(
      await requisicao({ metodo: 'POST', url: URL_RECOLHIMENTOS, corpo }),
      contextoDaRota(),
    );
    const comoCidadao = await POST(
      await requisicao({
        metodo: 'POST',
        url: URL_RECOLHIMENTOS,
        perfil: 'CIDADAO',
        usuarioId: String(cidadao._id),
        corpo,
      }),
      contextoDaRota(),
    );

    expect(semSessao.status).toBe(401);
    expect(comoCidadao.status).toBe(403);
    expect((await comoCidadao.json()).erro.codigo).toBe('PERFIL_NAO_PERMITIDO');
    expect((await Recolhimento.listar()).length).toBe(0);
  });

  it('422 PESO_TOTAL_DIVERGENTE quando o cliente envia um total diferente', async () => {
    const { gestor, corpo } = await cenario();

    const resposta = await POST(
      await requisicao({
        metodo: 'POST',
        url: URL_RECOLHIMENTOS,
        perfil: 'GESTOR',
        usuarioId: String(gestor._id),
        corpo: { ...corpo, pesoTotalKg: 12 },
      }),
      contextoDaRota(),
    );

    expect(resposta.status).toBe(422);
    expect((await resposta.json()).erro.codigo).toBe('PESO_TOTAL_DIVERGENTE');
    expect((await Recolhimento.listar()).length).toBe(0);
  });

  it('400 VALIDACAO para material repetido', async () => {
    const { gestor, corpo } = await cenario();

    const resposta = await POST(
      await requisicao({
        metodo: 'POST',
        url: URL_RECOLHIMENTOS,
        perfil: 'GESTOR',
        usuarioId: String(gestor._id),
        corpo: { ...corpo, itens: [...corpo.itens, ...corpo.itens] },
      }),
      contextoDaRota(),
    );
    const json = await resposta.json();

    expect(resposta.status).toBe(400);
    expect(json.erro.campos).toHaveProperty(['itens.1.tipoMaterialId']);
  });
});

describe('GET /api/gestor/recolhimentos e /api/gestor/pontos/ocupacao', () => {
  it('lista com resumo separado e mostra a ocupação com alerta', async () => {
    const { gestor, corpo } = await cenario();
    const sessao = { perfil: 'GESTOR' as const, usuarioId: String(gestor._id) };

    const antes = await getOcupacao(
      await requisicao({ ...sessao, url: URL_OCUPACAO }),
      contextoDaRota(),
    );
    const pontosAntes = await antes.json();

    expect(antes.status).toBe(200);
    expect(pontosAntes[0].materiais[0]).toMatchObject({ percentual: 90, alerta: true });

    await POST(
      await requisicao({ ...sessao, metodo: 'POST', url: URL_RECOLHIMENTOS, corpo }),
      contextoDaRota(),
    );

    const lista = await GET(
      await requisicao({ ...sessao, url: `${URL_RECOLHIMENTOS}?pagina=1&limite=5` }),
      contextoDaRota(),
    );
    const json = await lista.json();

    expect(lista.status).toBe(200);
    expect(json).toMatchObject({
      total: 1,
      pagina: 1,
      limite: 5,
      resumo: {
        descartes: { quantidade: 0, totalKg: 0 },
        recolhimentos: { quantidade: 1, totalKg: 10 },
      },
    });

    const depois = await getOcupacao(
      await requisicao({ ...sessao, url: URL_OCUPACAO }),
      contextoDaRota(),
    );

    expect((await depois.json())[0].materiais[0]).toMatchObject({ percentual: 80, alerta: true });
  });
});
