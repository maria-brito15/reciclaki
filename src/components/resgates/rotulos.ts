// src/components/resgates/rotulos.ts
import { formatarPontos } from '@/lib/formatadores';
import type { SituacaoResgate } from '@/types/api';

export const FORMATO_CODIGO_RESGATE = /^RES-\d{4}-\d{5}$/;

export const ROTULO_SITUACAO_RESGATE: Record<SituacaoResgate, string> = {
  DISPONIVEL: 'Disponível',
  UTILIZADO: 'Utilizado',
};

export function rotuloPontos(pontos: number): string {
  return `${formatarPontos(pontos)} ${pontos === 1 ? 'ponto' : 'pontos'}`;
}
