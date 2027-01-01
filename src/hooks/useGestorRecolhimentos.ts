// src/hooks/useGestorRecolhimentos.ts
'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api, montarQuery } from '@/lib/fetcher';
import type { ListaRecolhimentos, OcupacaoPonto } from '@/types/api';

export const CHAVE_RECOLHIMENTOS = ['gestor', 'recolhimentos'] as const;
export const CHAVE_OCUPACAO = ['gestor', 'ocupacao'] as const;

export function useRecolhimentos(filtro: { pagina: number; limite?: number }) {
  return useQuery({
    queryKey: [...CHAVE_RECOLHIMENTOS, filtro],
    queryFn: () => api<ListaRecolhimentos>(`/api/gestor/recolhimentos${montarQuery(filtro)}`),
    placeholderData: keepPreviousData,
  });
}

export function useOcupacao(filtro: { somenteAlerta?: boolean } = {}) {
  return useQuery({
    queryKey: [...CHAVE_OCUPACAO, filtro],
    queryFn: () => api<OcupacaoPonto[]>(`/api/gestor/pontos/ocupacao${montarQuery(filtro)}`),
    placeholderData: keepPreviousData,
  });
}
