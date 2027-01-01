// src/lib/sugestoes-gestor.ts
import type { Coordenadas } from './geo';

export function urlCadastroPontoDaSugestao(localizacao: Coordenadas): string {
  const [lng, lat] = localizacao;

  return `/gestor/pontos/novo?lat=${lat}&lng=${lng}`;
}
