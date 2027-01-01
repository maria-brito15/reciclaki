// src/hooks/useEntregaCatador.ts
'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/fetcher';
import type { RegistrarDescarteEntrada } from '@/schemas/descartes';
import type { DescarteCriado } from '@/types/api';
import { CHAVE_DESCARTES } from './useDescartes';
import { CHAVE_ME } from './useMe';

export function useRegistrarEntrega() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (entrada: RegistrarDescarteEntrada) =>
      api<DescarteCriado>('/api/descartes/catador', { method: 'POST', corpo: entrada }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CHAVE_ME }),
        queryClient.invalidateQueries({ queryKey: CHAVE_DESCARTES }),
      ]);
    },
  });
}
