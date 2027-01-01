// src/hooks/useResgates.ts
'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/fetcher';
import type { Recompensa, Resgate, ResgateCriado, ResgateDoGestor } from '@/types/api';
import { CHAVE_ME } from './useMe';

export const CHAVE_RECOMPENSAS = ['recompensas'] as const;
export const CHAVE_RESGATES = ['resgates'] as const;

const chaveGestor = (codigo: string | null) => [...CHAVE_RESGATES, 'gestor', codigo] as const;

export function useRecompensas() {
  return useQuery({
    queryKey: CHAVE_RECOMPENSAS,
    queryFn: () => api<Recompensa[]>('/api/recompensas'),
  });
}

export function useMeusResgates() {
  return useQuery({
    queryKey: [...CHAVE_RESGATES, 'meus'],
    queryFn: () => api<Resgate[]>('/api/resgates/meus'),
  });
}

export function useResgatar() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (recompensaId: string) =>
      api<ResgateCriado>('/api/resgates', { method: 'POST', corpo: { recompensaId } }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: CHAVE_ME });
      void queryClient.invalidateQueries({ queryKey: CHAVE_RESGATES });
    },
  });
}

export function useResgateDoGestor(codigo: string | null) {
  return useQuery({
    queryKey: chaveGestor(codigo),
    queryFn: () => api<ResgateDoGestor>(`/api/gestor/resgates/${encodeURIComponent(codigo!)}`),
    enabled: codigo !== null,
    staleTime: 0,
  });
}

export function useUtilizarResgate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (codigo: string) =>
      api<ResgateDoGestor>(`/api/resgates/${encodeURIComponent(codigo)}/utilizar`, {
        method: 'PATCH',
      }),
    onSuccess: (resgate) => queryClient.setQueryData(chaveGestor(resgate.codigo), resgate),

    onError: (_erro, codigo) => queryClient.invalidateQueries({ queryKey: chaveGestor(codigo) }),
  });
}
