// src/components/mapa/MarcadorPonto.tsx
'use client';

import Link from 'next/link';
import L from 'leaflet';
import { Marker, Popup } from 'react-leaflet';
import { formatarDistancia } from '@/lib/formatadores';
import { linkDeRota, type Coordenadas } from '@/lib/geo';
import type { Ponto } from '@/types/api';

const comoIcone = (
  arquivo: string,
  largura: number,
  altura: number,
  ancora: [number, number],
  texto: string,
) =>
  L.icon({
    iconUrl: `/marcadores/${arquivo}.svg`,
    iconSize: [largura, altura],
    iconAnchor: ancora,
    popupAnchor: [0, -34],
    className: texto,
  });

export const iconePonto = comoIcone('ponto-ativo', 30, 40, [15, 39], 'rk-marcador');

export const iconeSelecao = comoIcone('selecao', 30, 40, [15, 39], 'rk-marcador');

export const iconeInativo = comoIcone('ponto-inativo', 30, 40, [15, 39], 'rk-marcador');

export const iconeUsuario = comoIcone('usuario', 20, 20, [10, 10], 'rk-marcador');

interface MarcadorPontoProps {
  ponto: Ponto;

  posicao: [number, number];
}

export function MarcadorPonto({ ponto, posicao }: MarcadorPontoProps) {
  return (
    <Marker
      position={posicao}
      icon={iconePonto}
      title={ponto.nome}
      alt={`Ponto de coleta: ${ponto.nome}`}
    >
      <Popup>
        <div>
          <strong>{ponto.nome}</strong>
          <span>
            {ponto.endereco.logradouro}, {ponto.endereco.numero} - {ponto.endereco.bairro}
          </span>
          {ponto.distanciaMetros !== undefined ? (
            <span>a {formatarDistancia(ponto.distanciaMetros)}</span>
          ) : null}
          <div className="rk-acoes">
            <Link href={`/descartes/novo?ponto=${ponto.id}`}>Registrar descarte aqui</Link>
            <Link href={`/pontos/${ponto.id}`}>Ver detalhes</Link>
            <a
              href={linkDeRota(ponto.localizacao as Coordenadas)}
              target="_blank"
              rel="noopener noreferrer"
            >
              Traçar rota
            </a>
          </div>
        </div>
      </Popup>
    </Marker>
  );
}
