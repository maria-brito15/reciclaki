// src/models/tipos-materiais.ts
import { ModeloRestHeart, exigir, numero, texto } from './repository';
import type { Id } from './comum';
export interface ITipoMaterial {
  _id: Id;
  nome: string;
  corLixeira: string;
  instrucoesSeparacao: string;
  pontosPorQuilo: number;
  perigoso: boolean;
  palavrasChave: string[];
}
export const TipoMaterial = new ModeloRestHeart<ITipoMaterial>('tiposMateriais', (d) => {
  exigir(
    texto(d.nome) && texto(d.corLixeira) && texto(d.instrucoesSeparacao),
    'Nome, cor da lixeira e instruções são obrigatórios.',
  );
  exigir(
    numero(d.pontosPorQuilo) && d.pontosPorQuilo > 0,
    'pontosPorQuilo deve ser maior que zero.',
  );
});
