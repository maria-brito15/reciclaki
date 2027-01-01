// src/hooks/useGeolocalizacao.ts
'use client';

import { useCallback, useEffect, useState } from 'react';
import { CENTRO_BH } from '@/lib/geo';

export type StatusGeolocalizacao =
  'inicial' | 'carregando' | 'permitido' | 'negado' | 'indisponivel';

export interface PosicaoLatLng {
  lat: number;
  lng: number;
}

export interface OpcoesGeolocalizacao {
  automatico?: boolean;
}

export function useGeolocalizacao({ automatico = true }: OpcoesGeolocalizacao = {}) {
  const [coordenadas, setCoordenadas] = useState<PosicaoLatLng | null>(null);
  const [status, setStatus] = useState<StatusGeolocalizacao>('inicial');

  const obter = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setStatus('indisponivel');

      return;
    }
    setStatus('carregando');
    navigator.geolocation.getCurrentPosition(
      (posicao) => {
        setCoordenadas({ lat: posicao.coords.latitude, lng: posicao.coords.longitude });
        setStatus('permitido');
      },
      (erro) => {
        setCoordenadas(null);
        setStatus(erro.code === erro.PERMISSION_DENIED ? 'negado' : 'indisponivel');
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
    );
  }, []);

  useEffect(() => {
    if (automatico) obter();
  }, [automatico, obter]);

  return {
    coordenadas,
    posicao: coordenadas ?? { lat: CENTRO_BH.lat, lng: CENTRO_BH.lng },
    status,
    usandoCentroPadrao: coordenadas === null,
    obter,
  };
}
