// src/components/mapa/MapaLeaflet.tsx
'use client';

import { useEffect } from 'react';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { ZOOM_PADRAO, paraLatLng } from '@/lib/geo';
import type { Ponto } from '@/types/api';
import { MarcadorPonto, iconeSelecao, iconeUsuario } from './MarcadorPonto';

export interface PosicaoMapa {
  lat: number;
  lng: number;
}

export interface MapaLeafletProps {
  centro: PosicaoMapa;
  zoom?: number;
  pontos?: readonly Ponto[];

  usuario?: PosicaoMapa | null;

  selecionado?: PosicaoMapa | null;
  aoClicar?: (posicao: PosicaoMapa) => void;
  altura?: string;
  rotulo?: string;
}

function AcompanharCentro({ centro, zoom }: { centro: PosicaoMapa; zoom: number }) {
  const mapa = useMap();

  useEffect(() => {
    mapa.panTo([centro.lat, centro.lng]);
  }, [mapa, centro.lat, centro.lng]);

  useEffect(() => {
    mapa.setZoom(zoom);
  }, [mapa, zoom]);

  return null;
}

function CapturarCliques({ aoClicar }: { aoClicar: (posicao: PosicaoMapa) => void }) {
  useMapEvents({
    click: (evento) => aoClicar({ lat: evento.latlng.lat, lng: evento.latlng.lng }),
  });

  return null;
}

export default function MapaLeaflet({
  centro,
  zoom = ZOOM_PADRAO,
  pontos = [],
  usuario = null,
  selecionado = null,
  aoClicar,
  altura = '24rem',
  rotulo = 'Mapa de pontos de coleta',
}: MapaLeafletProps) {
  return (
    <div role="region" aria-label={rotulo}>
      <MapContainer
        center={[centro.lat, centro.lng]}
        zoom={zoom}
        scrollWheelZoom
        style={{ height: altura }}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />
        <AcompanharCentro centro={centro} zoom={zoom} />
        {aoClicar ? <CapturarCliques aoClicar={aoClicar} /> : null}
        {usuario ? (
          <Marker
            position={[usuario.lat, usuario.lng]}
            icon={iconeUsuario}
            alt="Sua localização"
            interactive={false}
          />
        ) : null}
        {selecionado ? (
          <Marker
            position={[selecionado.lat, selecionado.lng]}
            icon={iconeSelecao}
            alt="Local selecionado"
            interactive={false}
          />
        ) : null}
        {pontos.map((ponto) => (
          <MarcadorPonto key={ponto.id} ponto={ponto} posicao={paraLatLng(ponto.localizacao)} />
        ))}
      </MapContainer>
    </div>
  );
}
