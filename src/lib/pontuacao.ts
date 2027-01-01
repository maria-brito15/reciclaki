// src/lib/pontuacao.ts
// Estimativa de pontos no cliente (módulo puro: sem config nem módulos de servidor).
// O valor oficial é sempre calculado pelo servidor; aqui só alimentamos a prévia na tela.

export const GRAMAS_POR_KG = 1000;

export interface ItemParaPontuar {
  gramas: number;
  pontosPorQuilo: number;
}

/** Converte kg em gramas inteiras; lança se o peso for inválido ou tiver mais de 3 casas. */
export function paraGramas(pesoKg: number): number {
  if (typeof pesoKg !== 'number' || !Number.isFinite(pesoKg) || pesoKg <= 0) {
    throw new Error('O peso deve ser um número maior que 0.');
  }

  const gramas = Math.round(pesoKg * GRAMAS_POR_KG);

  if (gramas <= 0 || Math.abs(pesoKg * GRAMAS_POR_KG - gramas) > 1e-6) {
    throw new Error('O peso aceita no máximo 3 casas decimais (gramas).');
  }

  return gramas;
}

export function calcularPontos(itens: readonly ItemParaPontuar[]): number {
  const soma = itens.reduce((total, item) => total + item.gramas * item.pontosPorQuilo, 0);

  return Math.round(soma / GRAMAS_POR_KG);
}

/** Quilos em gramas inteiras (0 quando inválido); só para somas/comparacoes na tela. */
export function kgEmGramas(kg: number | undefined): number {
  return typeof kg === "number" && Number.isFinite(kg) && kg > 0 ? Math.round(kg * GRAMAS_POR_KG) : 0;
}
