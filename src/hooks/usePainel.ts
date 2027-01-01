// src/hooks/usePainel.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/fetcher';
import type { Painel } from '@/schemas/painel';

export const CHAVE_PAINEL = ['painel'] as const;

export function usePainel() {
  return useQuery({
    queryKey: CHAVE_PAINEL,
    queryFn: () => api<Painel>('/api/painel', { redirecionarSeNaoAutenticado: false }),
  });
}
