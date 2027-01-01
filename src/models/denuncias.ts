// src/models/denuncias.ts
import { ModeloRestHeart, exigir, texto } from './repository';
import {
  SITUACOES_DENUNCIA,
  validarGeoPoint,
  type IGeoPoint,
  type Id,
  type SituacaoDenuncia,
} from './comum';
export interface IHistoricoDenuncia {
  situacao: SituacaoDenuncia;
  dataHora: Date;
  fotoUrl?: string;
}
export interface IDenuncia {
  _id: Id;
  protocolo: string;
  usuarioId: Id;
  localizacao: IGeoPoint;
  fotoUrl: string;
  descricao: string;
  situacao: SituacaoDenuncia;
  historico: IHistoricoDenuncia[];
}
export const Denuncia = new ModeloRestHeart<IDenuncia>('denuncias', (d) => {
  exigir(texto(d.protocolo) && /^REC-\d{4}-\d{5}$/.test(d.protocolo), 'Protocolo inválido.');
  exigir(d.usuarioId, 'usuarioId é obrigatório.');
  exigir(d.localizacao, 'localizacao é obrigatória.');
  validarGeoPoint(d.localizacao);
  exigir(texto(d.fotoUrl) && texto(d.descricao), 'Foto e descrição são obrigatórias.');
  exigir(
    !d.situacao || (SITUACOES_DENUNCIA as readonly string[]).includes(d.situacao),
    'Situação inválida.',
  );
});
