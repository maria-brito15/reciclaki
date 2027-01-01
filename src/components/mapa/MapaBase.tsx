// src/components/mapa/MapaBase.tsx
'use client';

import dynamic from 'next/dynamic';
import { EstadoCarregando } from '@/components/comum/EstadoCarregando';

export const MapaBase = dynamic(() => import('./MapaLeaflet'), {
  ssr: false,
  loading: () => <EstadoCarregando mensagem="Carregando o mapa..." />,
});
