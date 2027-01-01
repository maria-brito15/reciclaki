// src/models/descartes.ts
import { ModeloRestHeart, exigir, numero } from './repository';
import { SITUACOES_DESCARTE, type Id, type SituacaoDescarte } from './comum';
export interface IItemDescarte {
  tipoMaterialId: Id;
  pesoKg: number;
  unidades?: number;
  pontosPorQuiloAplicado: number;
}
export interface IDescarte {
  _id: Id;
  usuarioId: Id;
  pontoColetaId: Id;
  dataHora: Date;
  pontosGerados: number;
  situacao: SituacaoDescarte;
  observacoes?: string;
  fotoComprovanteUrl?: string;
  itens: IItemDescarte[];
}
export const Descarte = new ModeloRestHeart<IDescarte>('descartes', (d) => {
  exigir(d.usuarioId && d.pontoColetaId, 'Usuário e ponto de coleta são obrigatórios.');
  exigir(
    numero(d.pontosGerados) && Number.isInteger(d.pontosGerados) && d.pontosGerados >= 0,
    'pontosGerados inválido.',
  );
  exigir(Array.isArray(d.itens) && d.itens.length > 0, 'Informe ao menos um item.');
  for (const item of d.itens)
    exigir(
      numero(item.pesoKg) &&
        item.pesoKg > 0 &&
        numero(item.pontosPorQuiloAplicado) &&
        item.pontosPorQuiloAplicado >= 0,
      'Item de descarte inválido.',
    );
  exigir(
    !d.situacao || (SITUACOES_DESCARTE as readonly string[]).includes(d.situacao),
    'Situação inválida.',
  );
});
