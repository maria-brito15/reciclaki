// src/hooks/useDescartes.ts
'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, montarQuery } from '@/lib/fetcher';
import type { RegistrarDescarteEntrada } from '@/schemas/descartes';
import type { Descarte, DescarteCriado, Pagina } from '@/types/api';
import { CHAVE_ME } from './useMe';

export const CHAVE_DESCARTES = ['descartes'] as const;

export function useMeusDescartes(pagina: number, limite = 10) {
  return useQuery({
    queryKey: [...CHAVE_DESCARTES, 'meus', { pagina, limite }],
    queryFn: () => api<Pagina<Descarte>>(`/api/descartes/meus${montarQuery({ pagina, limite })}`),
    placeholderData: keepPreviousData,
  });
}

export function useRegistrarDescarte() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (entrada: RegistrarDescarteEntrada) =>
      api<DescarteCriado>('/api/descartes', { method: 'POST', corpo: entrada }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CHAVE_ME }),
        queryClient.invalidateQueries({ queryKey: CHAVE_DESCARTES }),
      ]);
    },
  });
}
