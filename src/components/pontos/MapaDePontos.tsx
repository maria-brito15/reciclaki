// src/components/pontos/MapaDePontos.tsx
'use client';

import { useState } from 'react';
import { EstadoCarregando } from '@/components/comum/EstadoCarregando';
import { EstadoErro } from '@/components/comum/EstadoErro';
import { MapaBase } from '@/components/mapa/MapaBase';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useGeolocalizacao } from '@/hooks/useGeolocalizacao';
import { usePontosDoMapa } from '@/hooks/usePontos';
import { mensagemDeErro } from '@/lib/fetcher';
import { formatarDistancia } from '@/lib/formatadores';
import { RAIO_MAXIMO_METROS, RAIO_PADRAO_METROS, ZOOM_PADRAO } from '@/lib/geo';
import type { Ponto } from '@/types/api';
import { ListaPontos } from './ListaPontos';

const RAIOS = [RAIO_PADRAO_METROS, 5_000, 10_000, RAIO_MAXIMO_METROS] as const;
const ZOOM_COM_LOCALIZACAO = 14;

interface MapaDePontosProps {
  localizacao?: ReturnType<typeof useGeolocalizacao>;
  /** Quando há busca por material, mostra só os pontos que aceitam o material. */
  filtro?: { material: string; pontos: Ponto[] } | null;
  aoLimparFiltro?: () => void;
}

export function MapaDePontos({ localizacao, filtro, aoLimparFiltro }: MapaDePontosProps) {
  const [raio, setRaio] = useState<number>(RAIO_PADRAO_METROS);
  const [modo, setModo] = useState<'mapa' | 'lista'>('mapa');
  const { data, isPending, isError, error, refetch, geo } = usePontosDoMapa(raio, localizacao);
  const pontos = filtro ? filtro.pontos : (data ?? []);
  const semLocalizacao = geo.status === 'negado' || geo.status === 'indisponivel';

  return (
    <section className="rk-mapa-pontos" aria-labelledby="titulo-mapa">
      <div className="rk-mapa-pontos__topo">
        <div>
          <h2 id="titulo-mapa">Pontos de coleta</h2>
          <p>Encontre onde descartar cada material em Belo Horizonte.</p>
        </div>
        {geo.coordenadas ? (
          <div className="rk-campo">
            <Label htmlFor="mapa-raio">Raio da busca</Label>
            <select
              className="rk-select"
              id="mapa-raio"
              value={raio}
              onChange={(e) => setRaio(Number(e.target.value))}
            >
              {RAIOS.map((metros) => (
                <option key={metros} value={metros}>
                  {formatarDistancia(metros)}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>

      {filtro ? (
        <div className="rk-aviso rk-aviso--info" role="status">
          <span>
            Mostrando {pontos.length} {pontos.length === 1 ? 'ponto' : 'pontos'} que aceitam{' '}
            <strong>{filtro.material}</strong>.
          </span>
          {aoLimparFiltro ? (
            <Button variante="fantasma" onClick={aoLimparFiltro}>
              Ver todos os pontos
            </Button>
          ) : null}
        </div>
      ) : null}

      {semLocalizacao ? (
        <p className="rk-dica">
          Sem a sua localização, mostramos os pontos em ordem alfabética, com o mapa no centro de
          Belo Horizonte.
        </p>
      ) : null}

      <div className="rk-alternar" role="group" aria-label="Forma de visualização">
        <button
          type="button"
          className="rk-chip"
          aria-pressed={modo === 'mapa'}
          onClick={() => setModo('mapa')}
        >
          Mapa
        </button>
        <button
          type="button"
          className="rk-chip"
          aria-pressed={modo === 'lista'}
          onClick={() => setModo('lista')}
        >
          Lista
        </button>
      </div>

      <div className="rk-mapa-pontos__corpo" data-modo={modo}>
        <div className="rk-mapa-pontos__mapa">
          <MapaBase
            centro={geo.posicao}
            zoom={geo.coordenadas ? ZOOM_COM_LOCALIZACAO : ZOOM_PADRAO}
            pontos={pontos}
            usuario={geo.coordenadas}
            altura="32rem"
          />
        </div>
        <div className="rk-mapa-pontos__lista">
          {!filtro && isPending ? <EstadoCarregando mensagem="Carregando pontos..." /> : null}
          {!filtro && isError ? (
            <EstadoErro mensagem={mensagemDeErro(error)} aoTentarDeNovo={() => void refetch()} />
          ) : null}
          {filtro || data ? (
            <ListaPontos
              pontos={pontos}
              mensagemVazia={
                filtro
                  ? 'Nenhum ponto ativo encontrado para este material. Tente outro material.'
                  : geo.coordenadas
                    ? `Não há pontos de coleta a até ${formatarDistancia(raio)} de você. Tente aumentar o raio da busca.`
                    : 'Não há pontos de coleta ativos no momento.'
              }
            />
          ) : null}
        </div>
      </div>
    </section>
  );
}
