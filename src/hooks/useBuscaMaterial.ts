// src/hooks/useBuscaMaterial.ts
'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api, montarQuery } from '@/lib/fetcher';
import type { MaterialComPontos } from '@/types/api';
import type { PosicaoLatLng } from './useGeolocalizacao';

export const CHAVE_BUSCA_MATERIAL = ['pontos', 'busca'] as const;

export function useBuscaMaterial(material: string, posicao: PosicaoLatLng | null) {
  const termo = material.trim();

  return useQuery({
    queryKey: [...CHAVE_BUSCA_MATERIAL, { termo, posicao }],
    queryFn: () =>
      api<MaterialComPontos[]>(
        `/api/pontos/busca${montarQuery({ material: termo, lat: posicao?.lat, lng: posicao?.lng })}`,
      ),
    enabled: termo.length > 0,
    placeholderData: keepPreviousData,
  });
}
