// src/schemas/descartes.test.ts
import { describe, expect, it } from 'vitest';
import { registrarDescarteSchema } from './descartes';

function mensagens(entrada: unknown): string[] {
  const resultado = registrarDescarteSchema.safeParse(entrada);

  return resultado.success ? [] : resultado.error.issues.map((i) => i.message);
}

describe('registrarDescarteSchema — mensagens de campos vazios', () => {
  it('pede a escolha do ponto e do material em vez de "identificador inválido"', () => {
    const erros = mensagens({ pontoColetaId: '', itens: [{ tipoMaterialId: '', pesoKg: 1 }] });

    expect(erros).toContain('Escolha o ponto de coleta.');
    expect(erros).toContain('Escolha o material.');
    expect(erros).not.toContain('Identificador inválido.');
  });

  it('pede o peso quando ele não foi informado', () => {
    const erros = mensagens({
      pontoColetaId: 'a'.repeat(24),
      itens: [{ tipoMaterialId: 'b'.repeat(24), pesoKg: undefined }],
    });

    expect(erros).toEqual(['Informe o peso em kg.']);
  });

  it('continua recusando identificadores malformados', () => {
    expect(mensagens({ pontoColetaId: 'xyz', itens: [] })).toContain('Identificador inválido.');
  });
});
