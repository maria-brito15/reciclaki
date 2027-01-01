// src/lib/pesos.ts
import { config } from './config';
import { erro } from './erros';

export const GRAMAS_POR_KG = 1000;

export function paraGramas(pesoKg: number): number {
  if (typeof pesoKg !== 'number' || !Number.isFinite(pesoKg) || pesoKg <= 0) {
    throw erro('PESO_INVALIDO', 'O peso deve ser um número maior que 0.');
  }

  const gramas = Math.round(pesoKg * GRAMAS_POR_KG);

  if (gramas <= 0 || Math.abs(pesoKg * GRAMAS_POR_KG - gramas) > 1e-6) {
    throw erro('PESO_INVALIDO', 'O peso aceita no máximo 3 casas decimais (gramas).');
  }

  return gramas;
}

export function gramasParaKg(gramas: number): number {
  return gramas / GRAMAS_POR_KG;
}

export function validarPesoItem(pesoKg: number, tetoKg: number = config.pesoMaximoItemKg): number {
  const gramas = paraGramas(pesoKg);

  if (gramas > Math.round(tetoKg * GRAMAS_POR_KG)) {
    throw erro('PESO_INVALIDO', `O peso de cada item deve ser de no máximo ${tetoKg} kg.`);
  }

  return gramas;
}

export interface ItemParaPontuar {
  gramas: number;
  pontosPorQuilo: number;
}

export function calcularPontos(itens: readonly ItemParaPontuar[]): number {
  const soma = itens.reduce((total, item) => total + item.gramas * item.pontosPorQuilo, 0);

  return Math.round(soma / GRAMAS_POR_KG);
}

export function somarGramas(itens: readonly { gramas: number }[]): number {
  return itens.reduce((total, item) => total + item.gramas, 0);
}
