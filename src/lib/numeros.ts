// src/lib/numeros.ts
export function paraNumero(texto: string): number | null {
  const normalizado = texto.trim().replace(',', '.');

  if (normalizado === '') return null;

  const numero = Number(normalizado);

  return Number.isFinite(numero) ? numero : null;
}
