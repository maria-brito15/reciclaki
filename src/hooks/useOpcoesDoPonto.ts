// src/hooks/useOpcoesDoPonto.ts
'use client';

import { useMemo } from 'react';
import type { Material, Ponto } from '@/types/api';

export interface OpcaoMaterial {
  id: string;
  nome: string;
  pontosPorQuilo: number;
  perigoso: boolean;
}

export function opcoesDoPonto(
  ponto: Ponto | undefined,
  catalogo: readonly Material[],
): OpcaoMaterial[] {
  if (!ponto) return [];

  const porId = new Map(catalogo.map((material) => [material.id, material]));

  return ponto.materiaisAceitos.flatMap((aceito) => {
    const material = porId.get(aceito.tipoMaterialId);

    if (!material || (material.perigoso && !ponto.aceitaPerigosos)) return [];

    return [
      {
        id: material.id,
        nome: material.nome,
        pontosPorQuilo: material.pontosPorQuilo,
        perigoso: material.perigoso,
      },
    ];
  });
}

export function useOpcoesDoPonto(ponto: Ponto | undefined, catalogo: readonly Material[]) {
  return useMemo(() => opcoesDoPonto(ponto, catalogo), [ponto, catalogo]);
}
