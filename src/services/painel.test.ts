// src/services/painel.test.ts
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Denuncia, Descarte, ObjectId, Organizacao, Recolhimento } from '@/models';
import type { Id } from '@/models/comum';
import { COLECOES } from '@/models';
import { restheart } from '@/lib/restheart';
import { montarSeed } from '../../scripts/seed-dados';
import { limparCachePainel, obterPainel, percorrerColecao } from '@/services/painel';
import { encerrarBanco, iniciarBanco, limparBanco } from '@/test/banco';
import { criarPontoColeta, criarTipoMaterial, criarUsuario } from '@/test/fabricas';

beforeAll(iniciarBanco);
afterAll(encerrarBanco);
beforeEach(async () => {
  await limparBanco();
  limparCachePainel();
});

const oid = (id: Id) => new ObjectId(String(id));

async function criarDescarte(usuarioId: Id, pontoId: Id, materialId: Id, pesosKg: number[]) {
  return Descarte.create({
    usuarioId: oid(usuarioId),
    pontoColetaId: oid(pontoId),
    pontosGerados: 1,
    itens: pesosKg.map((pesoKg) => ({
      tipoMaterialId: oid(materialId),
      pesoKg,
      pontosPorQuiloAplicado: 10,
    })),
  });
}

async function criarRecolhimento(pontoId: Id, organizacaoId: Id, materialId: Id, pesoKg: number) {
  return Recolhimento.create({
    pontoColetaId: oid(pontoId),
    organizacaoId: oid(organizacaoId),
    pesoTotalKg: pesoKg,
    itens: [{ tipoMaterialId: oid(materialId), pesoKg }],
  });
}

async function criarOrganizacao() {
  return Organizacao.create({
    tipoOrganizacao: 'COOPERATIVA',
    razaoSocial: 'Cooperativa Teste',
    cnpj: '12345678000199',
    nomeContato: 'Contato',
    telefone: '31999990000',
    email: 'coop@teste.com',
    endereco: {
      logradouro: 'Rua A',
      numero: '1',
      bairro: 'Centro',
      cidade: 'Belo Horizonte',
      estado: 'MG',
      cep: '30110000',
    },
  });
}

let sequenciaDenuncia = 0;

async function criarDenuncia(usuarioId: Id, situacao: 'RECEBIDA' | 'RESOLVIDA') {
  return Denuncia.create({
    protocolo: `REC-2026-${String(++sequenciaDenuncia).padStart(5, '0')}`,
    usuarioId: oid(usuarioId),
    localizacao: { type: 'Point', coordinates: [-43.94, -19.92] },
    fotoUrl: 'https://exemplo.com/foto.jpg',
    descricao: 'Lixo acumulado na calçada.',
    situacao,
  });
}

describe('painel de transparência (RF-11)', () => {
  it('banco vazio: todos os indicadores zerados', async () => {
    expect(await obterPainel()).toEqual({
      pontosAtivos: 0,
      denunciasResolvidas: 0,
      descartes: { totalKg: 0, porPerfil: { CIDADAO: 0, CATADOR: 0 } },
      recolhimentos: { totalKg: 0 },
      atualizadoEm: expect.any(String),
    });
  });

  it('conta apenas pontos ATIVO e denúncias RESOLVIDA', async () => {
    const material = await criarTipoMaterial();
    const usuario = await criarUsuario();

    await criarPontoColeta([material._id]);
    await criarPontoColeta([material._id]);
    await criarPontoColeta([material._id], { situacao: 'INATIVO' });
    await criarDenuncia(usuario._id, 'RESOLVIDA');
    await criarDenuncia(usuario._id, 'RECEBIDA');

    const painel = await obterPainel();

    expect(painel.pontosAtivos).toBe(2);
    expect(painel.denunciasResolvidas).toBe(1);
  });

  it('separa o peso dos descartes por perfil e soma todos os itens', async () => {
    const material = await criarTipoMaterial();
    const ponto = await criarPontoColeta([material._id]);
    const cidadao = await criarUsuario({ perfil: 'CIDADAO' });
    const catador = await criarUsuario({ perfil: 'CATADOR' });

    await criarDescarte(cidadao._id, ponto._id, material._id, [1.5, 2.25]);
    await criarDescarte(cidadao._id, ponto._id, material._id, [0.25]);
    await criarDescarte(catador._id, ponto._id, material._id, [10, 0.5]);

    const { descartes } = await obterPainel();

    expect(descartes).toEqual({ totalKg: 14.5, porPerfil: { CIDADAO: 4, CATADOR: 10.5 } });
  });

  it('soma sem erro de ponto flutuante (1,001 + 0,001 = 1,002 kg exatos)', async () => {
    const material = await criarTipoMaterial();
    const ponto = await criarPontoColeta([material._id]);
    const cidadao = await criarUsuario({ perfil: 'CIDADAO' });

    await criarDescarte(cidadao._id, ponto._id, material._id, [1.001, 0.001]);

    expect((await obterPainel()).descartes.porPerfil.CIDADAO).toBe(1.002);
  });

  it('recolhimentos ficam separados e não entram no total de descartes', async () => {
    const material = await criarTipoMaterial();
    const ponto = await criarPontoColeta([material._id]);
    const organizacao = await criarOrganizacao();
    const cidadao = await criarUsuario({ perfil: 'CIDADAO' });

    await criarDescarte(cidadao._id, ponto._id, material._id, [3]);
    await criarRecolhimento(ponto._id, organizacao._id, material._id, 40);
    await criarRecolhimento(ponto._id, organizacao._id, material._id, 2.5);

    const painel = await obterPainel();

    expect(painel.recolhimentos.totalKg).toBe(42.5);
    expect(painel.descartes.totalKg).toBe(3);
  });

  it('mantém o resultado em cache por 60 s até o cache ser limpo', async () => {
    const material = await criarTipoMaterial();

    await criarPontoColeta([material._id]);
    expect((await obterPainel()).pontosAtivos).toBe(1);

    await criarPontoColeta([material._id]);
    expect((await obterPainel()).pontosAtivos).toBe(1);

    limparCachePainel();
    expect((await obterPainel()).pontosAtivos).toBe(2);
  });

  it('percorrerColecao visita todos os documentos, sem repetir, com páginas pequenas', async () => {
    const material = await criarTipoMaterial();
    const criados = await Promise.all(
      Array.from({ length: 5 }, () => criarPontoColeta([material._id])),
    );
    const vistos: string[] = [];

    await percorrerColecao(
      'pontosColeta',
      { projecao: { nome: 1 } },
      (d) => vistos.push(String(d._id)),
      2,
    );

    expect(vistos).toHaveLength(5);
    expect(new Set(vistos)).toEqual(new Set(criados.map((c) => String(c._id))));
  });
});

describe('painel com o seed (Anexo E.2, passo 11)', () => {
  it('devolve 5,5 kg de cidadãos, 50 kg de catadores, 54,5 kg recolhidos, 1 denúncia resolvida e 1 ponto ativo', async () => {
    const dados = await montarSeed('senha-de-teste-123');

    for (const { nome } of COLECOES) {
      for (const documento of dados[nome]) await restheart.substituirPorId(nome, documento);
    }

    expect(await obterPainel()).toEqual({
      pontosAtivos: 1,
      denunciasResolvidas: 1,
      descartes: { totalKg: 55.5, porPerfil: { CIDADAO: 5.5, CATADOR: 50 } },
      recolhimentos: { totalKg: 54.5 },
      atualizadoEm: expect.any(String),
    });
  });
});
