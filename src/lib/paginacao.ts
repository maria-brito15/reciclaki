// src/lib/paginacao.ts
import { z } from 'zod';

export const LIMITE_PADRAO = 20;
export const LIMITE_MAXIMO = 100;

export const paginacaoSchema = z.object({
  pagina: z.coerce.number().int().min(1).default(1),
  limite: z.coerce.number().int().min(1).max(LIMITE_MAXIMO).default(LIMITE_PADRAO),
});

export type Paginacao = z.infer<typeof paginacaoSchema>;

export interface PaginaDeResultados<T> {
  itens: T[];
  pagina: number;
  limite: number;
  total: number;
}

export function calcularSkip({ pagina, limite }: Paginacao): number {
  return (pagina - 1) * limite;
}

export function paginar<T>(
  itens: T[],
  total: number,
  { pagina, limite }: Paginacao,
): PaginaDeResultados<T> {
  return { itens, pagina, limite, total };
}
