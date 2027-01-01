// src/models/sugestoes-pontos.ts
import { ModeloRestHeart, exigir, texto } from './repository';
import {
  SITUACOES_SUGESTAO,
  validarGeoPoint,
  type IGeoPoint,
  type Id,
  type SituacaoSugestao,
} from './comum';
export interface ISugestaoPonto {
  _id: Id;
  usuarioId: Id;
  localizacao: IGeoPoint;
  fotoUrl: string;
  descricao: string;
  situacao: SituacaoSugestao;
  demandaPopular: boolean;
  criadoEm: Date;
}
export const SugestaoPonto = new ModeloRestHeart<ISugestaoPonto>('sugestoesPontos', (d) => {
  exigir(d.usuarioId, 'usuarioId é obrigatório.');
  exigir(d.localizacao, 'localizacao é obrigatória.');
  validarGeoPoint(d.localizacao);
  exigir(texto(d.fotoUrl) && texto(d.descricao), 'Foto e descrição são obrigatórias.');
  exigir(
    !d.situacao || (SITUACOES_SUGESTAO as readonly string[]).includes(d.situacao),
    'Situação inválida.',
  );
});
