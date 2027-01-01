// src/models/recolhimentos.ts
import { ModeloRestHeart, exigir, numero } from './repository';
import { SITUACOES_RECOLHIMENTO, type Id, type SituacaoRecolhimento } from './comum';
export interface IItemRecolhimento {
  tipoMaterialId: Id;
  pesoKg: number;
}
export interface IRecolhimento {
  _id: Id;
  pontoColetaId: Id;
  organizacaoId: Id;
  dataHora: Date;
  pesoTotalKg: number;
  situacao: SituacaoRecolhimento;
  placaVeiculo?: string;
  nomeResponsavel?: string;
  itens: IItemRecolhimento[];
}
export const Recolhimento = new ModeloRestHeart<IRecolhimento>('recolhimentos', (d) => {
  exigir(d.pontoColetaId && d.organizacaoId, 'Ponto de coleta e organização são obrigatórios.');
  exigir(numero(d.pesoTotalKg) && d.pesoTotalKg >= 0, 'pesoTotalKg inválido.');
  exigir(Array.isArray(d.itens) && d.itens.length > 0, 'Informe ao menos um item.');
  for (const item of d.itens)
    exigir(numero(item.pesoKg) && item.pesoKg > 0, 'Peso do item inválido.');
  exigir(
    !d.situacao || (SITUACOES_RECOLHIMENTO as readonly string[]).includes(d.situacao),
    'Situação inválida.',
  );
});
