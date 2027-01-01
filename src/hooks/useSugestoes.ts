// src/hooks/useSugestoes.ts
'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, montarQuery } from '@/lib/fetcher';
import type { CriarSugestaoEntrada } from '@/schemas/sugestoes';
import type { ApoioRegistrado, Pagina, Sugestao } from '@/types/api';

export const CHAVE_SUGESTOES = ['sugestoes'] as const;

export interface FiltroSugestoes {
  lat?: number;
  lng?: number;
  raio?: number;
  pagina?: number;
  limite?: number;
}

export function useSugestoes(filtro: FiltroSugestoes = {}, { habilitado = true } = {}) {
  return useQuery({
    queryKey: [...CHAVE_SUGESTOES, 'lista', filtro],
    queryFn: () => api<Pagina<Sugestao>>(`/api/sugestoes${montarQuery({ ...filtro })}`),
    enabled: habilitado,
  });
}

export function useSugestao(id: string) {
  return useQuery({
    queryKey: [...CHAVE_SUGESTOES, 'detalhe', id],
    queryFn: () => api<Sugestao>(`/api/sugestoes/${id}`),
    retry: false,
  });
}

export function useCriarSugestao() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (entrada: CriarSugestaoEntrada) =>
      api<Sugestao>('/api/sugestoes', { method: 'POST', corpo: entrada }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE_SUGESTOES }),
  });
}

export function useApoiarSugestao() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (sugestaoId: string) =>
      api<ApoioRegistrado>(`/api/sugestoes/${sugestaoId}/apoios`, { method: 'POST' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVE_SUGESTOES }),
  });
}
