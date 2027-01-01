// src/services/recolhimentos.test.ts
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { ErroApp } from '@/lib/erros';
import { TransacaoRestHeart } from '@/lib/restheart';
import { Descarte, PontoColeta, Recolhimento } from '@/models';
import { encerrarBanco, iniciarBanco, limparBanco } from '@/test/banco';
import {
  criarOrganizacao,
  criarPontoColeta,
  criarTipoMaterial,
  criarUsuario,
} from '@/test/fabricas';
import { listarRecolhimentos, registrarRecolhimento, resumoMovimentacao } from './recolhimentos';

async function erroDe(promessa: Promise<unknown>): Promise<ErroApp> {
  try {
    await promessa;
  } catch (e) {
    if (e instanceof ErroApp) return e;
    throw e;
  }
  throw new Error('Era esperado um erro.');
}

async function cenario({ situacao = 'ATIVO' as 'ATIVO' | 'INATIVO' } = {}) {
  const papel = await criarTipoMaterial({ nome: 'Papel' });
  const vidro = await criarTipoMaterial({ nome: 'Vidro' });
  const metal = await criarTipoMaterial({ nome: 'Metal' });
  const organizacao = await criarOrganizacao([papel._id, vidro._id, metal._id]);
  const ponto = await criarPontoColeta([], {
    situacao,
    materiaisAceitos: [
      { tipoMaterialId: papel._id, capacidadeMaximaKg: 100, acumuladoKg: 30 },
      { tipoMaterialId: vidro._id, capacidadeMaximaKg: 50, acumuladoKg: 0.3 },
    ],
  });

  return { papel, vidro, metal, organizacao, ponto };
}

async function acumulado(pontoId: unknown, materialId: unknown): Promise<number> {
  const ponto = await PontoColeta.obterPorId(String(pontoId));

  return ponto!.materiaisAceitos.find((m) => String(m.tipoMaterialId) === String(materialId))!
    .acumuladoKg;
}

beforeAll(async () => {
  await iniciarBanco();
});

afterEach(async () => {
  vi.restoreAllMocks();
  await limparBanco();
});

afterAll(async () => {
  await encerrarBanco();
});

describe('registrarRecolhimento', () => {
  it('grava o recolhimento, calcula o peso total no servidor e abate o acumulado', async () => {
    const { papel, vidro, organizacao, ponto } = await cenario();

    const recolhimento = await registrarRecolhimento({
      pontoColetaId: String(ponto._id),
      organizacaoId: String(organizacao._id),
      itens: [
        { tipoMaterialId: String(papel._id), pesoKg: 12.345 },
        { tipoMaterialId: String(vidro._id), pesoKg: 0.1 },
      ],
      placaVeiculo: 'abc-1d23',
      nomeResponsavel: '  Marlene  ',
    });

    expect(recolhimento.pesoTotalKg).toBe(12.445);
    expect(recolhimento.placaVeiculo).toBe('ABC-1D23');
    expect(recolhimento.nomeResponsavel).toBe('Marlene');
    expect(recolhimento.pontoNome).toBe(ponto.nome);
    expect(recolhimento.organizacaoNome).toBe(organizacao.razaoSocial);
    expect(recolhimento.itens.map((i) => i.nome)).toEqual(['Papel', 'Vidro']);
    expect((await Recolhimento.listar()).length).toBe(1);
    expect(await acumulado(ponto._id, papel._id)).toBe(17.655);
    expect(await acumulado(ponto._id, vidro._id)).toBe(0.2);
  });

  it('aceita o pesoTotalKg do cliente quando bate com a soma dos itens', async () => {
    const { papel, vidro, organizacao, ponto } = await cenario();

    const recolhimento = await registrarRecolhimento({
      pontoColetaId: String(ponto._id),
      organizacaoId: String(organizacao._id),
      itens: [
        { tipoMaterialId: String(papel._id), pesoKg: 0.1 },
        { tipoMaterialId: String(vidro._id), pesoKg: 0.2 },
      ],
      pesoTotalKg: 0.1 + 0.2,
    });

    expect(recolhimento.pesoTotalKg).toBe(0.3);
  });

  it('aceita ponto INATIVO', async () => {
    const { papel, organizacao, ponto } = await cenario({ situacao: 'INATIVO' });

    await registrarRecolhimento({
      pontoColetaId: String(ponto._id),
      organizacaoId: String(organizacao._id),
      itens: [{ tipoMaterialId: String(papel._id), pesoKg: 30 }],
    });

    expect(await acumulado(ponto._id, papel._id)).toBe(0);
  });

  it('PESO_TOTAL_DIVERGENTE: responde 422 e não grava nada', async () => {
    const { papel, organizacao, ponto } = await cenario();

    const e = await erroDe(
      registrarRecolhimento({
        pontoColetaId: String(ponto._id),
        organizacaoId: String(organizacao._id),
        itens: [{ tipoMaterialId: String(papel._id), pesoKg: 10 }],
        pesoTotalKg: 10.001,
      }),
    );

    expect(e.codigo).toBe('PESO_TOTAL_DIVERGENTE');
    expect(e.status).toBe(422);
    expect(e.campos).toHaveProperty('pesoTotalKg');
    expect((await Recolhimento.listar()).length).toBe(0);
    expect(await acumulado(ponto._id, papel._id)).toBe(30);
  });

  it('EXCEDE_ACUMULADO: não grava nada e mantém o acumulado', async () => {
    const { papel, vidro, organizacao, ponto } = await cenario();

    const e = await erroDe(
      registrarRecolhimento({
        pontoColetaId: String(ponto._id),
        organizacaoId: String(organizacao._id),
        itens: [
          { tipoMaterialId: String(papel._id), pesoKg: 5 },
          { tipoMaterialId: String(vidro._id), pesoKg: 0.301 },
        ],
      }),
    );

    expect(e.codigo).toBe('EXCEDE_ACUMULADO');
    expect(e.status).toBe(422);
    expect(e.campos).toHaveProperty(['itens.1.pesoKg']);
    expect((await Recolhimento.listar()).length).toBe(0);
    expect(await acumulado(ponto._id, papel._id)).toBe(30);
    expect(await acumulado(ponto._id, vidro._id)).toBe(0.3);
  });

  it('ORG_NAO_PROCESSA: organização sem o material', async () => {
    const { papel, vidro, ponto } = await cenario();
    const organizacao = await criarOrganizacao([papel._id]);

    const e = await erroDe(
      registrarRecolhimento({
        pontoColetaId: String(ponto._id),
        organizacaoId: String(organizacao._id),
        itens: [
          { tipoMaterialId: String(papel._id), pesoKg: 1 },
          { tipoMaterialId: String(vidro._id), pesoKg: 0.1 },
        ],
      }),
    );

    expect(e.codigo).toBe('ORG_NAO_PROCESSA');
    expect(e.status).toBe(422);
    expect(e.campos).toHaveProperty(['itens.1.tipoMaterialId']);
    expect((await Recolhimento.listar()).length).toBe(0);
  });

  it('MATERIAL_NAO_ACEITO: ponto que não cataloga o material', async () => {
    const { metal, organizacao, ponto } = await cenario();

    const e = await erroDe(
      registrarRecolhimento({
        pontoColetaId: String(ponto._id),
        organizacaoId: String(organizacao._id),
        itens: [{ tipoMaterialId: String(metal._id), pesoKg: 1 }],
      }),
    );

    expect(e.codigo).toBe('MATERIAL_NAO_ACEITO');
  });

  it('NAO_ENCONTRADO: ponto ou organização inexistentes', async () => {
    const { papel, organizacao, ponto } = await cenario();
    const idInexistente = '665f00000000000000009999';

    const semPonto = await erroDe(
      registrarRecolhimento({
        pontoColetaId: idInexistente,
        organizacaoId: String(organizacao._id),
        itens: [{ tipoMaterialId: String(papel._id), pesoKg: 1 }],
      }),
    );
    const semOrganizacao = await erroDe(
      registrarRecolhimento({
        pontoColetaId: String(ponto._id),
        organizacaoId: idInexistente,
        itens: [{ tipoMaterialId: String(papel._id), pesoKg: 1 }],
      }),
    );

    expect(semPonto.codigo).toBe('NAO_ENCONTRADO');
    expect(semPonto.campos).toHaveProperty('pontoColetaId');
    expect(semOrganizacao.codigo).toBe('NAO_ENCONTRADO');
    expect(semOrganizacao.campos).toHaveProperty('organizacaoId');
  });

  it('VALIDACAO: material inexistente, repetido ou peso inválido', async () => {
    const { papel, organizacao, ponto } = await cenario();
    const base = { pontoColetaId: String(ponto._id), organizacaoId: String(organizacao._id) };

    const inexistente = await erroDe(
      registrarRecolhimento({
        ...base,
        itens: [{ tipoMaterialId: '665f00000000000000009999', pesoKg: 1 }],
      }),
    );
    const repetido = await erroDe(
      registrarRecolhimento({
        ...base,
        itens: [
          { tipoMaterialId: String(papel._id), pesoKg: 1 },
          { tipoMaterialId: String(papel._id), pesoKg: 2 },
        ],
      }),
    );
    const pesoZero = await erroDe(
      registrarRecolhimento({ ...base, itens: [{ tipoMaterialId: String(papel._id), pesoKg: 0 }] }),
    );

    expect(inexistente.codigo).toBe('VALIDACAO');
    expect(repetido.codigo).toBe('VALIDACAO');
    expect(repetido.campos).toHaveProperty(['itens.1.tipoMaterialId']);
    expect(pesoZero.codigo).toBe('PESO_INVALIDO');
    expect(pesoZero.campos).toHaveProperty(['itens.0.pesoKg']);
    expect((await Recolhimento.listar()).length).toBe(0);
  });

  it('rollback: falha ao abater o acumulado desfaz o recolhimento já gravado', async () => {
    const { papel, organizacao, ponto } = await cenario();
    const original = TransacaoRestHeart.prototype.atualizarCondicional;
    const espiao = vi
      .spyOn(TransacaoRestHeart.prototype, 'atualizarCondicional')
      .mockImplementation(async function (this: TransacaoRestHeart, colecao, filtro, atualizacao) {
        if (colecao !== 'pontosColeta') return original.call(this, colecao, filtro, atualizacao);

        throw new Error('falha simulada ao abater o acumulado');
      });

    await expect(
      registrarRecolhimento({
        pontoColetaId: String(ponto._id),
        organizacaoId: String(organizacao._id),
        itens: [{ tipoMaterialId: String(papel._id), pesoKg: 10 }],
      }),
    ).rejects.toThrow('falha simulada ao abater o acumulado');

    expect(espiao).toHaveBeenCalled();
    vi.restoreAllMocks();
    expect((await Recolhimento.listar()).length).toBe(0);
    expect(await acumulado(ponto._id, papel._id)).toBe(30);
  });
});

describe('registrarRecolhimento: concorrência', () => {
  it('dois recolhimentos simultâneos que somam mais que o acumulado: só um passa', async () => {
    const { papel, organizacao, ponto } = await cenario();
    const pedir = () =>
      registrarRecolhimento({
        pontoColetaId: String(ponto._id),
        organizacaoId: String(organizacao._id),
        itens: [{ tipoMaterialId: String(papel._id), pesoKg: 20 }],
      });

    const resultados = await Promise.allSettled([pedir(), pedir()]);
    const recusados = resultados.filter((r) => r.status === 'rejected');

    expect(resultados.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(recusados[0]).toMatchObject({ reason: { codigo: 'EXCEDE_ACUMULADO' } });
    expect((await Recolhimento.listar()).length).toBe(1);
    expect(await acumulado(ponto._id, papel._id)).toBe(10);
  });
});

describe('listarRecolhimentos e resumoMovimentacao', () => {
  it('lista do mais recente para o mais antigo, com filtro por ponto', async () => {
    const { papel, organizacao, ponto } = await cenario();
    const outroPonto = await criarPontoColeta([papel._id], {
      materiaisAceitos: [{ tipoMaterialId: papel._id, capacidadeMaximaKg: 100, acumuladoKg: 10 }],
    });
    const base = { organizacaoId: String(organizacao._id) };

    await registrarRecolhimento(
      {
        ...base,
        pontoColetaId: String(ponto._id),
        itens: [{ tipoMaterialId: String(papel._id), pesoKg: 1 }],
      },
      { agora: new Date('2026-09-01T10:00:00Z') },
    );
    await registrarRecolhimento(
      {
        ...base,
        pontoColetaId: String(ponto._id),
        itens: [{ tipoMaterialId: String(papel._id), pesoKg: 2 }],
      },
      { agora: new Date('2026-09-02T10:00:00Z') },
    );
    await registrarRecolhimento({
      ...base,
      pontoColetaId: String(outroPonto._id),
      itens: [{ tipoMaterialId: String(papel._id), pesoKg: 3 }],
    });

    const todos = await listarRecolhimentos({ pagina: 1, limite: 20 });
    const doPonto = await listarRecolhimentos({
      pagina: 1,
      limite: 20,
      pontoColetaId: String(ponto._id),
    });

    expect(todos.total).toBe(3);
    expect(doPonto.total).toBe(2);
    expect(doPonto.itens.map((r) => r.pesoTotalKg)).toEqual([2, 1]);
    expect(doPonto.itens[0]!.itens[0]!.nome).toBe('Papel');
  });

  it('contabiliza recolhimentos separados dos descartes', async () => {
    const { papel, organizacao, ponto } = await cenario();
    const usuario = await criarUsuario();

    await Descarte.create({
      usuarioId: usuario._id,
      pontoColetaId: ponto._id,
      pontosGerados: 20,
      itens: [
        { tipoMaterialId: papel._id, pesoKg: 4.5, pontosPorQuiloAplicado: 2 },
        { tipoMaterialId: papel._id, pesoKg: 5.5, pontosPorQuiloAplicado: 2 },
      ],
    });
    await registrarRecolhimento({
      pontoColetaId: String(ponto._id),
      organizacaoId: String(organizacao._id),
      itens: [{ tipoMaterialId: String(papel._id), pesoKg: 7.25 }],
    });

    expect(await resumoMovimentacao()).toEqual({
      descartes: { quantidade: 1, totalKg: 10 },
      recolhimentos: { quantidade: 1, totalKg: 7.25 },
    });
  });

  it('resumo zerado quando não há movimentação', async () => {
    expect(await resumoMovimentacao()).toEqual({
      descartes: { quantidade: 0, totalKg: 0 },
      recolhimentos: { quantidade: 0, totalKg: 0 },
    });
  });
});
