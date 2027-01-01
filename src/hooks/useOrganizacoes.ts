// src/hooks/useOrganizacoes.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/fetcher';
import type { OrganizacaoResumo } from '@/types/api';

export const CHAVE_ORGANIZACOES = ['organizacoes'] as const;

export function useOrganizacoes() {
  return useQuery({
    queryKey: CHAVE_ORGANIZACOES,
    queryFn: () =>
      api<OrganizacaoResumo[]>('/api/organizacoes', { redirecionarSeNaoAutenticado: false }),
    staleTime: 10 * 60 * 1000,
  });
}
