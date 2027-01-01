// src/hooks/useMe.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { api, ehApiErro } from '@/lib/fetcher';
import type { Usuario } from '@/types/api';

export const CHAVE_ME = ['me'] as const;

async function buscarMe(): Promise<Usuario | null> {
  try {
    return await api<Usuario>('/api/me', { redirecionarSeNaoAutenticado: false });
  } catch (e) {
    if (ehApiErro(e) && e.status === 401) return null;
    throw e;
  }
}

export function useMe() {
  const consulta = useQuery({
    queryKey: CHAVE_ME,
    queryFn: buscarMe,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  return {
    ...consulta,
    usuario: consulta.data ?? null,
    logado: Boolean(consulta.data),
  };
}
