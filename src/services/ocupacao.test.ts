// src/services/ocupacao.test.ts
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { calcularPercentual, emAlerta, LIMIAR_ALERTA_OCUPACAO } from '@/lib/ocupacao';
import { encerrarBanco, iniciarBanco, limparBanco } from '@/test/banco';
import { criarPontoColeta, criarTipoMaterial } from '@/test/fabricas';
import { listarOcupacao } from './ocupacao';

describe('regras de ocupação', () => {
  it('alerta a partir de 80%', () => {
    expect(LIMIAR_ALERTA_OCUPACAO).toBe(80);
    expect(emAlerta(79.9)).toBe(false);
    expect(emAlerta(80)).toBe(true);
    expect(emAlerta(80.1)).toBe(true);
    expect(emAlerta(120)).toBe(true);
  });

  it('calcula o percentual e trata capacidade zero', () => {
    expect(calcularPercentual(25, 100)).toBe(25);
    expect(calcularPercentual(0, 0)).toBe(0);
    expect(calcularPercentual(5, 0)).toBe(100);
  });
});

describe('listarOcupacao', () => {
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
    const papel = await criarTipoMaterial({ nome: 'Papel' });
    const vidro = await criarTipoMaterial({ nome: 'Vidro' });
    const cheio = await criarPontoColeta([], {
      nome: 'B - Ponto cheio',
      capacidadeMaximaKg: 1000,
      materiaisAceitos: [
        { tipoMaterialId: papel._id, capacidadeMaximaKg: 100, acumuladoKg: 85 },
        { tipoMaterialId: vidro._id, capacidadeMaximaKg: 100, acumuladoKg: 80 },
      ],
    });
    const inativo = await criarPontoColeta([], {
      nome: 'A - Ponto inativo',
      situacao: 'INATIVO',
      capacidadeMaximaKg: 500,
      materiaisAceitos: [{ tipoMaterialId: papel._id, capacidadeMaximaKg: 200, acumuladoKg: 20 }],
    });

    return { papel, vidro, cheio, inativo };
  }

  it('mostra acumulado, capacidade e alerta por material, incluindo pontos INATIVOS', async () => {
    const { cheio, inativo } = await cenario();

    const ocupacao = await listarOcupacao();

    expect(ocupacao.map((p) => p.pontoId)).toEqual([String(inativo._id), String(cheio._id)]);

    const [pontoInativo, pontoCheio] = ocupacao;

    expect(pontoInativo).toMatchObject({ situacao: 'INATIVO', alerta: false, percentual: 4 });
    expect(pontoCheio).toMatchObject({
      acumuladoKg: 165,
      capacidadeMaximaKg: 1000,
      percentual: 16.5,
      alerta: true,
    });
    expect(pontoCheio!.materiais).toEqual([
      expect.objectContaining({ nome: 'Papel', acumuladoKg: 85, percentual: 85, alerta: true }),
      expect.objectContaining({ nome: 'Vidro', acumuladoKg: 80, percentual: 80, alerta: true }),
    ]);
  });

  it('filtra por ponto e por pontos em alerta', async () => {
    const { cheio, inativo } = await cenario();

    const somenteAlerta = await listarOcupacao({ somenteAlerta: true });
    const umPonto = await listarOcupacao({ pontoColetaId: String(inativo._id) });

    expect(somenteAlerta.map((p) => p.pontoId)).toEqual([String(cheio._id)]);
    expect(umPonto.map((p) => p.pontoId)).toEqual([String(inativo._id)]);
  });
});
