// src/models/apoios-sugestoes.ts
import { ModeloRestHeart, exigir } from './repository';
import type { Id } from './comum';
export interface IApoioSugestao {
  _id: Id;
  sugestaoPontoId: Id;
  usuarioId: Id;
  criadoEm: Date;
}
export const ApoioSugestao = new ModeloRestHeart<IApoioSugestao>('apoiosSugestoes', (d) => {
  exigir(d.sugestaoPontoId && d.usuarioId, 'Sugestão e usuário são obrigatórios.');
});
