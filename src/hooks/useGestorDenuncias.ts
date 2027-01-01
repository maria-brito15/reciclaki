// src/hooks/useGestorDenuncias.ts
'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, montarQuery } from '@/lib/fetcher';
import type { PaginaDeResultados } from '@/lib/paginacao';
import type { DenunciaGestor, DenunciaResumoGestor, SituacaoDenuncia } from '@/types/api';

export const CHAVE_DENUNCIAS_GESTOR = ['gestor', 'denuncias'] as const;

export interface FiltroDenunciasGestor {
  situacao?: SituacaoDenuncia;
  pagina: number;
  limite: number;
}

export function useDenunciasGestor({ situacao, pagina, limite }: FiltroDenunciasGestor) {
  return useQuery({
    queryKey: [...CHAVE_DENUNCIAS_GESTOR, 'lista', { situacao, pagina, limite }],
    queryFn: () =>
      api<PaginaDeResultados<DenunciaResumoGestor>>(
        `/api/gestor/denuncias${montarQuery({ situacao, pagina, limite })}`,
      ),
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
}

export function useDenunciaGestor(id: string) {
  return useQuery({
    queryKey: [...CHAVE_DENUNCIAS_GESTOR, 'detalhe', id],
    queryFn: () => api<DenunciaGestor>(`/api/gestor/denuncias/${id}`),
    staleTime: 0,
  });
}

export interface AvancoDenuncia {
  id: string;
  situacao: SituacaoDenuncia;
  fotoUrl?: string;
}

export function useAvancarDenuncia() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, situacao, fotoUrl }: AvancoDenuncia) =>
      api<DenunciaGestor>(`/api/gestor/denuncias/${id}`, {
        method: 'PATCH',
        corpo: { situacao, ...(fotoUrl ? { fotoUrl } : {}) },
      }),
    onSuccess: (denuncia, { id }) => {
      queryClient.setQueryData([...CHAVE_DENUNCIAS_GESTOR, 'detalhe', id], denuncia);
      void queryClient.invalidateQueries({ queryKey: [...CHAVE_DENUNCIAS_GESTOR, 'lista'] });
    },

    onSettled: (_dados, _erro, { id }) =>
      queryClient.invalidateQueries({ queryKey: [...CHAVE_DENUNCIAS_GESTOR, 'detalhe', id] }),
  });
}
