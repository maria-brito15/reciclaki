// src/lib/ocupacao.ts
export const LIMIAR_ALERTA_OCUPACAO = 80;

export function calcularPercentual(acumuladoKg: number, capacidadeMaximaKg: number): number {
  if (capacidadeMaximaKg <= 0) return acumuladoKg > 0 ? 100 : 0;

  return (acumuladoKg / capacidadeMaximaKg) * 100;
}

export function emAlerta(percentual: number): boolean {
  return percentual >= LIMIAR_ALERTA_OCUPACAO;
}

export function arredondarPercentual(percentual: number): number {
  return Math.round(percentual * 10) / 10;
}
