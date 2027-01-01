// src/hooks/usePontos.ts
'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, montarQuery } from '@/lib/fetcher';
import type { CriarPontoEntrada, EditarPontoEntrada } from '@/schemas/pontos';
import type { Ponto } from '@/types/api';
import { useGeolocalizacao } from './useGeolocalizacao';

export const CHAVE_PONTOS = ['pontos'] as const;
export const CHAVE_PONTOS_GESTOR = ['gestor', 'pontos'] as const;

export function usePontosAtivos() {
  return useQuery({
    queryKey: [...CHAVE_PONTOS, { situacao: 'ATIVO' }],
    queryFn: () => api<Ponto[]>('/api/pontos?situacao=ATIVO'),
    select: (pontos) => pontos.filter((ponto) => ponto.situacao === 'ATIVO'),
  });
}

export type GeolocalizacaoAtual = ReturnType<typeof useGeolocalizacao>;

/** Pontos para o mapa. A localização só é pedida quando a pessoa clica (nunca sozinha). */
export function usePontosDoMapa(raioMetros?: number, geoExterna?: GeolocalizacaoAtual) {
  const interna = useGeolocalizacao({ automatico: false });
  const geo = geoExterna ?? interna;
  const filtro = geo.coordenadas
    ? { lat: geo.coordenadas.lat, lng: geo.coordenadas.lng, raio: raioMetros }
    : {};
  const consulta = useQuery({
    queryKey: [...CHAVE_PONTOS, 'mapa', filtro],
    queryFn: () => api<Ponto[]>(`/api/pontos${montarQuery({ ...filtro, situacao: 'ATIVO' })}`),
    placeholderData: keepPreviousData,
  });

  return { ...consulta, geo };
}

export function usePonto(id: string) {
  return useQuery({
    queryKey: [...CHAVE_PONTOS, 'detalhe', id],
    queryFn: () => api<Ponto>(`/api/pontos/${encodeURIComponent(id)}`),
    retry: false,
  });
}

export function usePontosDoGestor() {
  return useQuery({
    queryKey: CHAVE_PONTOS_GESTOR,
    queryFn: () => api<Ponto[]>('/api/pontos?situacao=todas'),
  });
}

export function useCriarPonto() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (entrada: CriarPontoEntrada) =>
      api<Ponto>('/api/pontos', { method: 'POST', corpo: entrada }),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: CHAVE_PONTOS }),
        queryClient.invalidateQueries({ queryKey: CHAVE_PONTOS_GESTOR }),
      ]),
  });
}

export function useEditarPonto(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (entrada: EditarPontoEntrada) =>
      api<Ponto>(`/api/pontos/${encodeURIComponent(id)}`, { method: 'PATCH', corpo: entrada }),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: CHAVE_PONTOS }),
        queryClient.invalidateQueries({ queryKey: CHAVE_PONTOS_GESTOR }),
      ]),
  });
}
