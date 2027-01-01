// src/models/index.ts
import { ApoioSugestao } from './apoios-sugestoes';
import { Denuncia } from './denuncias';
import { Descarte } from './descartes';
import { Organizacao } from './organizacoes';
import { PontoColeta } from './pontos-coleta';
import { Recolhimento } from './recolhimentos';
import { Recompensa } from './recompensas';
import { Resgate } from './resgates';
import { SugestaoPonto } from './sugestoes-pontos';
import { TipoMaterial } from './tipos-materiais';
import { Usuario } from './usuarios';
import type { ModeloRestHeart } from './repository';

export * from './comum';
export * from './apoios-sugestoes';
export * from './denuncias';
export * from './descartes';
export * from './organizacoes';
export * from './pontos-coleta';
export * from './recolhimentos';
export * from './recompensas';
export * from './resgates';
export * from './sugestoes-pontos';
export * from './tipos-materiais';
export * from './usuarios';

export const COLECOES = [
  { nome: 'tiposMateriais', modelo: TipoMaterial },
  { nome: 'organizacoes', modelo: Organizacao },
  { nome: 'usuarios', modelo: Usuario },
  { nome: 'pontosColeta', modelo: PontoColeta },
  { nome: 'descartes', modelo: Descarte },
  { nome: 'recompensas', modelo: Recompensa },
  { nome: 'resgates', modelo: Resgate },
  { nome: 'recolhimentos', modelo: Recolhimento },
  { nome: 'denuncias', modelo: Denuncia },
  { nome: 'sugestoesPontos', modelo: SugestaoPonto },
  { nome: 'apoiosSugestoes', modelo: ApoioSugestao },
] as const;
export type NomeColecao = (typeof COLECOES)[number]['nome'];
export interface Colecao {
  nome: NomeColecao;
  modelo: ModeloRestHeart<any>;
}
export const MODELOS = COLECOES.map(({ modelo }) => modelo);
