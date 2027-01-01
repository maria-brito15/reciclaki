// src/hooks/useSugestoesGestor.ts
'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/fetcher';
import type { Sugestao } from '@/types/api';
import { CHAVE_SUGESTOES } from './useSugestoes';

export const CHAVE_SUGESTOES_GESTOR = [...CHAVE_SUGESTOES, 'gestor'] as const;

export function useSugestoesGestor() {
  return useQuery({
    queryKey: CHAVE_SUGESTOES_GESTOR,
    queryFn: () => api<Sugestao[]>('/api/gestor/sugestoes'),
    staleTime: 0,
  });
}

export function useModerarSugestao() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, decisao }: { id: string; decisao: 'APROVADA' | 'REJEITADA' }) =>
      api<Sugestao>(`/api/gestor/sugestoes/${id}`, { method: 'PATCH', corpo: { decisao } }),

    onSettled: () => queryClient.invalidateQueries({ queryKey: CHAVE_SUGESTOES }),
  });
}
