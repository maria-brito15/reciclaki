// src/hooks/useMateriais.ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/fetcher';
import type { Material } from '@/types/api';

export const CHAVE_MATERIAIS = ['materiais'] as const;

export function useMateriais() {
  return useQuery({
    queryKey: CHAVE_MATERIAIS,
    queryFn: () => api<Material[]>('/api/materiais'),
    staleTime: 10 * 60 * 1000,
  });
}
