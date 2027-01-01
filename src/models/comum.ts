// src/models/comum.ts
import { coordenadasValidas } from '@/lib/geo';

export class ObjectId {
  private readonly valor: string;

  constructor(valor: string) {
    if (!/^[a-f\d]{24}$/i.test(valor)) throw new Error(`ObjectId inválido: ${valor}`);
    this.valor = valor.toLowerCase();
  }

  toString(): string {
    return this.valor;
  }
  toJSON(): string {
    return this.valor;
  }
}

export type Id = ObjectId | string;
export const DIAS_SEMANA = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB', 'DOM'] as const;
export type DiaSemana = (typeof DIAS_SEMANA)[number];
export const SITUACOES_PONTO = ['ATIVO', 'INATIVO'] as const;
export type SituacaoPonto = (typeof SITUACOES_PONTO)[number];
export const SITUACOES_DESCARTE = ['REALIZADO'] as const;
export type SituacaoDescarte = (typeof SITUACOES_DESCARTE)[number];
export const SITUACOES_RESGATE = ['DISPONIVEL', 'UTILIZADO'] as const;
export type SituacaoResgate = (typeof SITUACOES_RESGATE)[number];
export const SITUACOES_RECOLHIMENTO = ['REALIZADO'] as const;
export type SituacaoRecolhimento = (typeof SITUACOES_RECOLHIMENTO)[number];
export const SITUACOES_DENUNCIA = [
  'RECEBIDA',
  'ENCAMINHADA_REGIONAL',
  'EQUIPE_DESIGNADA',
  'RESOLVIDA',
] as const;
export type SituacaoDenuncia = (typeof SITUACOES_DENUNCIA)[number];
export const SITUACOES_SUGESTAO = ['EM_ANALISE', 'APROVADA', 'REJEITADA'] as const;
export type SituacaoSugestao = (typeof SITUACOES_SUGESTAO)[number];
export const TIPOS_ORGANIZACAO = ['COOPERATIVA', 'ASSOCIACAO'] as const;
export type TipoOrganizacao = (typeof TIPOS_ORGANIZACAO)[number];
export const validarInteiro = (valor: number): boolean => Number.isInteger(valor);
export const REGEX_HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

export interface IEndereco {
  logradouro: string;
  numero: string;
  complemento?: string;
  bairro: string;
  cidade: string;
  estado: string;
  cep: string;
}
export interface IGeoPoint {
  type: 'Point';
  coordinates: number[];
}

export function validarEndereco(endereco: IEndereco): void {
  for (const campo of ['logradouro', 'numero', 'bairro', 'cidade', 'cep'] as const) {
    if (!endereco[campo]?.trim()) throw new Error(`endereco.${campo} é obrigatório.`);
  }
  if (!/^[A-Z]{2}$/i.test(endereco.estado))
    throw new Error('endereco.estado deve ter duas letras.');
}

export function validarGeoPoint(ponto: IGeoPoint): void {
  if (ponto.type !== 'Point' || !coordenadasValidas(ponto.coordinates)) {
    throw new Error('Coordenadas inválidas: use [longitude, latitude].');
  }
}
