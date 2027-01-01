// src/components/pontos/HomeInicio.tsx
'use client';

import { useState } from 'react';
import { BuscaMaterial, type ResultadoBusca } from '@/components/busca/BuscaMaterial';
import { useGeolocalizacao } from '@/hooks/useGeolocalizacao';
import { MapaDePontos } from './MapaDePontos';

/** Busca de material e mapa compartilham localização e resultado: a busca filtra o mapa. */
export function HomeInicio() {
  const localizacao = useGeolocalizacao({ automatico: false });
  const [resultado, setResultado] = useState<ResultadoBusca | null>(null);

  return (
    <div className="rk-home-busca">
      <BuscaMaterial
        localizacao={localizacao}
        aoMudarResultado={setResultado}
        mostrarResultados={false}
      />
      <MapaDePontos localizacao={localizacao} filtro={resultado} />
    </div>
  );
}
