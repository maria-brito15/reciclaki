import { describe, expect, it } from 'vitest';
import { calcularPontos, paraGramas } from './pontuacao';

describe('pontuacao (estimativa no cliente)', () => {
  it('calcula o exemplo do roteiro: 4,5 kg × 2 + 1 kg × 10 = 19 pontos', () => {
    expect(
      calcularPontos([
        { gramas: paraGramas(4.5), pontosPorQuilo: 2 },
        { gramas: paraGramas(1), pontosPorQuilo: 10 },
      ]),
    ).toBe(19);
  });

  it('arredonda para inteiro', () => {
    expect(calcularPontos([{ gramas: paraGramas(0.25), pontosPorQuilo: 2 }])).toBe(1);
  });

  it('converte kg em gramas inteiras sem erro de ponto flutuante', () => {
    expect(paraGramas(0.1 + 0.2)).toBe(300);
  });

  it('recusa peso zero, negativo, NaN ou com mais de 3 casas', () => {
    expect(() => paraGramas(0)).toThrow();
    expect(() => paraGramas(-1)).toThrow();
    expect(() => paraGramas(Number.NaN)).toThrow();
    expect(() => paraGramas(1.2345)).toThrow();
  });
});
