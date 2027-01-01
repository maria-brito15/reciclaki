// src/schemas/recolhimentos.test.ts
import { describe, expect, it } from 'vitest';
import { criarRecolhimentoSchema, listarRecolhimentosSchema } from './recolhimentos';

const ID_PONTO = '665f00000000000000000301';
const ID_ORG = '665f00000000000000000401';
const ID_PAPEL = '665f00000000000000000201';
const ID_PILHA = '665f00000000000000000202';

function caminhos(resultado: { success: boolean; error?: { issues: { path: unknown[] }[] } }) {
  return resultado.error?.issues.map((i) => i.path.join('.')) ?? [];
}

describe('criarRecolhimentoSchema', () => {
  const valido = {
    pontoColetaId: ID_PONTO,
    organizacaoId: ID_ORG,
    itens: [{ tipoMaterialId: ID_PAPEL, pesoKg: 5 }],
  };

  it('aceita um payload válido', () => {
    expect(criarRecolhimentoSchema.safeParse(valido).success).toBe(true);
  });

  it('exige ponto, organização e ao menos um item', () => {
    const resultado = criarRecolhimentoSchema.safeParse({
      pontoColetaId: '',
      organizacaoId: '',
      itens: [],
    });

    expect(caminhos(resultado)).toEqual(['pontoColetaId', 'organizacaoId', 'itens']);
  });

  it('rejeita material repetido na mesma listagem', () => {
    const resultado = criarRecolhimentoSchema.safeParse({
      ...valido,
      itens: [
        { tipoMaterialId: ID_PAPEL, pesoKg: 1 },
        { tipoMaterialId: ID_PILHA, pesoKg: 1 },
        { tipoMaterialId: ID_PAPEL, pesoKg: 2 },
      ],
    });

    expect(caminhos(resultado)).toEqual(['itens.2.tipoMaterialId']);
  });

  it('rejeita peso zero, negativo ou ausente', () => {
    const resultado = criarRecolhimentoSchema.safeParse({
      ...valido,
      itens: [
        { tipoMaterialId: ID_PAPEL, pesoKg: 0 },
        { tipoMaterialId: ID_PILHA, pesoKg: -1 },
      ],
    });
    const semPeso = criarRecolhimentoSchema.safeParse({
      ...valido,
      itens: [{ tipoMaterialId: ID_PAPEL, pesoKg: Number.NaN }],
    });

    expect(caminhos(resultado)).toEqual(['itens.0.pesoKg', 'itens.1.pesoKg']);
    expect(caminhos(semPeso)).toEqual(['itens.0.pesoKg']);
  });
});

describe('listarRecolhimentosSchema', () => {
  it('converte paginação e datas da query string', () => {
    const resultado = listarRecolhimentosSchema.parse({
      pagina: '2',
      limite: '10',
      de: '2026-09-01',
    });

    expect(resultado).toMatchObject({ pagina: 2, limite: 10 });
    expect(resultado.de).toBeInstanceOf(Date);
  });
});
