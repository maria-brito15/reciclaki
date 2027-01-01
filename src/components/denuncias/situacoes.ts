// src/components/denuncias/situacoes.ts
import type { SituacaoDenuncia } from '@/types/api';

export const ROTULO_SITUACAO_DENUNCIA: Record<SituacaoDenuncia, string> = {
  RECEBIDA: 'Recebida',
  ENCAMINHADA_REGIONAL: 'Encaminhada à regional',
  EQUIPE_DESIGNADA: 'Equipe designada',
  RESOLVIDA: 'Resolvida',
};

export const PROXIMA_SITUACAO_DENUNCIA: Record<SituacaoDenuncia, SituacaoDenuncia | null> = {
  RECEBIDA: 'ENCAMINHADA_REGIONAL',
  ENCAMINHADA_REGIONAL: 'EQUIPE_DESIGNADA',
  EQUIPE_DESIGNADA: 'RESOLVIDA',
  RESOLVIDA: null,
};

export const VARIANTE_SITUACAO_DENUNCIA: Record<SituacaoDenuncia, 'neutro' | 'info' | 'alerta' | 'sucesso'> = {
  RECEBIDA: 'neutro',
  ENCAMINHADA_REGIONAL: 'info',
  EQUIPE_DESIGNADA: 'alerta',
  RESOLVIDA: 'sucesso',
};
