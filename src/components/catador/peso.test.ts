import { describe, expect, it } from 'vitest';
import { ajustarPeso, erroDoPeso, lerPeso, PESO_MAXIMO_KG, textoDoPeso } from './peso';

describe('catador/peso', () => {
  describe('lerPeso', () => {
    it('aceita vírgula ou ponto e até 3 casas', () => {
      expect(lerPeso('0,5')).toBe(0.5);
      expect(lerPeso('12.345')).toBe(12.345);
      expect(lerPeso(' 2 ')).toBe(2);
    });

    it('recusa texto, negativo e mais de 3 casas', () => {
      expect(lerPeso('abc')).toBeNull();
      expect(lerPeso('-1')).toBeNull();
      expect(lerPeso('1,2345')).toBeNull();
      expect(lerPeso('')).toBeNull();
    });
  });

  describe('erroDoPeso', () => {
    it('pede o peso quando vazio', () => {
      expect(erroDoPeso('')).toBe('Informe o peso.');
    });

    it('recusa zero e valores acima do teto', () => {
      expect(erroDoPeso('0')).toBe('O peso deve ser maior que 0.');
      expect(erroDoPeso(String(PESO_MAXIMO_KG + 1))).toContain(`${PESO_MAXIMO_KG} kg`);
    });

    it('aceita peso válido e o próprio teto', () => {
      expect(erroDoPeso('0,5')).toBeNull();
      expect(erroDoPeso(String(PESO_MAXIMO_KG))).toBeNull();
    });
  });

  describe('ajustarPeso', () => {
    it('soma e subtrai 1 kg', () => {
      expect(ajustarPeso('2,5', 1)).toBe('3,5');
      expect(ajustarPeso('2,5', -1)).toBe('1,5');
    });

    it('não desce abaixo de 0,5 kg nem passa do teto', () => {
      expect(ajustarPeso('1', -1)).toBe('0,5');
      expect(ajustarPeso(String(PESO_MAXIMO_KG), 1)).toBe(String(PESO_MAXIMO_KG));
    });

    it('texto inválido parte de 1 kg', () => {
      expect(ajustarPeso('x', 1)).toBe('2');
    });
  });

  it('textoDoPeso usa vírgula decimal', () => {
    expect(textoDoPeso(1.5)).toBe('1,5');
  });
});
