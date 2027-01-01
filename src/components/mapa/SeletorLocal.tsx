'use client';

import { LocateFixed } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useGeolocalizacao } from '@/hooks/useGeolocalizacao';
import { CENTRO_BH, ZOOM_PADRAO, coordenadasValidas } from '@/lib/geo';
import { paraNumero } from '@/lib/numeros';
import { MapaBase } from './MapaBase';

const ZOOM_COM_LOCAL = 16;

interface SeletorLocalProps {
  lat: string;
  lng: string;
  aoMudar: (lat: string, lng: string) => void;
  erro?: string | null;
  idBase?: string;
}

function posicaoValida(lat: string, lng: string): { lat: number; lng: number } | null {
  const latitude = paraNumero(lat);
  const longitude = paraNumero(lng);

  if (latitude === null || longitude === null) return null;

  return coordenadasValidas([longitude, latitude]) ? { lat: latitude, lng: longitude } : null;
}

/** Escolha do local: GPS sob demanda, clique no mapa ou coordenadas digitadas (alternativa). */
export function SeletorLocal({ lat, lng, aoMudar, erro, idBase = 'ponto' }: SeletorLocalProps) {
  const geo = useGeolocalizacao({ automatico: false });
  const posicao = posicaoValida(lat, lng);
  const idErro = `${idBase}-localizacao-erro`;
  const aviso =
    geo.status === 'negado'
      ? 'Permissão negada. Clique no mapa para marcar o local.'
      : geo.status === 'indisponivel'
        ? 'Não foi possível obter sua localização. Clique no mapa para marcar o local.'
        : null;

  const aoMudarAtual = useRef(aoMudar);

  useEffect(() => {
    aoMudarAtual.current = aoMudar;
  });

  useEffect(() => {
    if (geo.coordenadas) {
      aoMudarAtual.current(String(geo.coordenadas.lat), String(geo.coordenadas.lng));
    }
  }, [geo.coordenadas]);

  return (
    <div className="rk-seletor-local">
      <MapaBase
        centro={posicao ?? CENTRO_BH}
        zoom={posicao ? ZOOM_COM_LOCAL : ZOOM_PADRAO}
        selecionado={posicao}
        aoClicar={({ lat: latitude, lng: longitude }) =>
          aoMudar(latitude.toFixed(6), longitude.toFixed(6))
        }
        altura="18rem"
        rotulo="Mapa para escolher o local (clique para marcar)"
      />

      <div className="rk-busca__local">
        <Button
          variante="contorno"
          carregando={geo.status === 'carregando'}
          onClick={() => geo.obter()}
        >
          <LocateFixed size={18} aria-hidden="true" />
          Usar minha localização
        </Button>
        <p aria-live="polite">
          {aviso ??
            (posicao
              ? 'Local marcado no mapa.'
              : 'Use o GPS ou clique no mapa para marcar o local.')}
        </p>
      </div>

      <details className="rk-detalhes">
        <summary>Informar coordenadas manualmente</summary>
        <div className="rk-grade-2">
          <div className="rk-campo">
            <Label htmlFor={`${idBase}-lat`}>Latitude</Label>
            <Input
              id={`${idBase}-lat`}
              inputMode="decimal"
              placeholder="-19,9167"
              value={lat}
              aria-invalid={Boolean(erro)}
              aria-describedby={erro ? idErro : undefined}
              onChange={(e) => aoMudar(e.target.value, lng)}
            />
          </div>
          <div className="rk-campo">
            <Label htmlFor={`${idBase}-lng`}>Longitude</Label>
            <Input
              id={`${idBase}-lng`}
              inputMode="decimal"
              placeholder="-43,9345"
              value={lng}
              aria-invalid={Boolean(erro)}
              aria-describedby={erro ? idErro : undefined}
              onChange={(e) => aoMudar(lat, e.target.value)}
            />
          </div>
        </div>
      </details>
      {erro ? (
        <p className="rk-campo__erro" id={idErro} role="alert">
          {erro}
        </p>
      ) : null}
    </div>
  );
}
