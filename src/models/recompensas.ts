// src/models/recompensas.ts
import { ModeloRestHeart, exigir, numero, texto } from './repository';
import { type Id } from './comum';
export interface IRecompensa {
  _id: Id;
  descricao: string;
  custoPontos: number;
  dataValidade: Date;
}
export const Recompensa = new ModeloRestHeart<IRecompensa>('recompensas', (d) => {
  exigir(texto(d.descricao), 'descricao é obrigatória.');
  exigir(
    numero(d.custoPontos) && Number.isInteger(d.custoPontos) && d.custoPontos >= 1,
    'custoPontos inválido.',
  );
  exigir(
    d.dataValidade instanceof Date || typeof d.dataValidade === 'string',
    'dataValidade é obrigatória.',
  );
});
