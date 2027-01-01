// src/lib/geo.ts
export type Coordenadas = [longitude: number, latitude: number];

export interface GeoPoint {
  type: 'Point';
  coordinates: Coordenadas;
}

export const CENTRO_BH = { lat: -19.9167, lng: -43.9345 } as const;
export const ZOOM_PADRAO = 12;

export const RAIO_PADRAO_METROS = 2_000;
export const RAIO_MAXIMO_METROS = 20_000;

export function coordenadasValidas(coordenadas: readonly number[]): boolean {
  if (coordenadas.length !== 2) return false;

  const [lng, lat] = coordenadas as [number, number];

  return (
    Number.isFinite(lng) &&
    Number.isFinite(lat) &&
    lng >= -180 &&
    lng <= 180 &&
    lat >= -90 &&
    lat <= 90
  );
}

export function paraGeoPoint(coordenadas: Coordenadas): GeoPoint {
  return { type: 'Point', coordinates: coordenadas };
}

export function paraLatLng(coordenadas: Coordenadas): [number, number] {
  return [coordenadas[1], coordenadas[0]];
}

export function limitarRaio(raioMetros?: number): number {
  if (!raioMetros || !Number.isFinite(raioMetros) || raioMetros <= 0) return RAIO_PADRAO_METROS;

  return Math.min(raioMetros, RAIO_MAXIMO_METROS);
}

export function distanciaEmMetros(a: Coordenadas, b: Coordenadas): number {
  const RAIO_TERRA = 6_371_000;
  const rad = (graus: number) => (graus * Math.PI) / 180;
  const dLat = rad(b[1] - a[1]);
  const dLng = rad(b[0] - a[0]);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dLng / 2) ** 2;

  return 2 * RAIO_TERRA * Math.asin(Math.sqrt(h));
}

export function linkDeRota(destino: Coordenadas): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${destino[1]},${destino[0]}`;
}

/** Converte latitude/longitude digitadas (com vírgula ou ponto) em [longitude, latitude] válido. */
export function coordenadasDeTexto(lat: string, lng: string): Coordenadas | undefined {
  const latitude = Number(lat.trim().replace(",", "."));
  const longitude = Number(lng.trim().replace(",", "."));

  if (lat.trim() === "" || lng.trim() === "") return undefined;

  const coordenadas: Coordenadas = [longitude, latitude];

  return coordenadasValidas(coordenadas) ? coordenadas : undefined;
}
