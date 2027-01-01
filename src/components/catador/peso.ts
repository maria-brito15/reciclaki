// src/components/catador/peso.ts
export const PESO_MAXIMO_KG = 200;
export const PESO_INICIAL_KG = 1;

const PASSO_KG = 1;
const PESO_MINIMO_BOTAO_KG = 0.5;
const FORMATO_PESO = /^\d+(\.\d{1,3})?$/;

export function lerPeso(texto: string): number | null {
  const normalizado = texto.trim().replace(',', '.');

  return FORMATO_PESO.test(normalizado) ? Number(normalizado) : null;
}

export function erroDoPeso(texto: string): string | null {
  if (!texto.trim()) return 'Informe o peso.';

  const peso = lerPeso(texto);

  if (peso === null) return 'Use um número com até 3 casas decimais (ex.: 0,5).';
  if (peso <= 0) return 'O peso deve ser maior que 0.';
  if (peso > PESO_MAXIMO_KG) {
    return `O peso de cada item deve ser de no máximo ${PESO_MAXIMO_KG} kg.`;
  }

  return null;
}

export function textoDoPeso(peso: number): string {
  return String(peso).replace('.', ',');
}

export function ajustarPeso(texto: string, direcao: 1 | -1): string {
  const atual = lerPeso(texto) ?? PESO_INICIAL_KG;
  const novo = Math.round((atual + direcao * PASSO_KG) * 1000) / 1000;

  return textoDoPeso(Math.min(PESO_MAXIMO_KG, Math.max(PESO_MINIMO_BOTAO_KG, novo)));
}
