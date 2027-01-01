// src/lib/sequencial.ts
import { restheart } from './restheart';
import { ehChaveDuplicada } from './erros';

export const MAX_TENTATIVAS = 5;

export function formatarCodigo(prefixo: string, ano: number, numero: number): string {
  return `${prefixo}-${ano}-${String(numero).padStart(5, '0')}`;
}

export function proximoNumero(ultimoCodigo: string | null | undefined): number {
  if (!ultimoCodigo) return 1;

  const numero = Number(ultimoCodigo.split('-').pop());

  return Number.isInteger(numero) ? numero + 1 : 1;
}

export async function proximoCodigo(
  colecao: string,
  campo: string,
  prefixo: string,
  opcoes: { ano?: number; salto?: number } = {},
): Promise<string> {
  const ano = opcoes.ano ?? new Date().getUTCFullYear();
  const [documento] = await restheart.listarFiltrado(colecao, {
    filtro: { [campo]: { $regex: `^${prefixo}-${ano}-` } },
    ordenar: { [campo]: -1 },
    limite: 1,
  });
  const ultimo = documento?.[campo];

  return formatarCodigo(
    prefixo,
    ano,
    proximoNumero(typeof ultimo === 'string' ? ultimo : null) + (opcoes.salto ?? 0),
  );
}

export async function comRetentativa<T>(
  operacao: () => Promise<T>,
  tentativas: number = MAX_TENTATIVAS,
): Promise<T> {
  for (let tentativa = 1; ; tentativa++) {
    try {
      return await operacao();
    } catch (e) {
      if (!ehChaveDuplicada(e) || tentativa >= tentativas) throw e;
    }
  }
}
