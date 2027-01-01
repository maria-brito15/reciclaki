// src/models/resgates.ts
import { ModeloRestHeart, exigir, numero, texto } from './repository';
import { SITUACOES_RESGATE, type Id, type SituacaoResgate } from './comum';
export interface IResgate {
  _id: Id;
  usuarioId: Id;
  recompensaId: Id;
  dataHora: Date;
  pontosUtilizados: number;
  codigo: string;
  situacao: SituacaoResgate;
}
export const Resgate = new ModeloRestHeart<IResgate>('resgates', (d) => {
  exigir(d.usuarioId && d.recompensaId, 'Usuário e recompensa são obrigatórios.');
  exigir(
    numero(d.pontosUtilizados) && Number.isInteger(d.pontosUtilizados) && d.pontosUtilizados >= 1,
    'pontosUtilizados inválido.',
  );
  exigir(texto(d.codigo) && /^RES-\d{4}-\d{5}$/.test(d.codigo), 'Código de resgate inválido.');
  exigir(
    !d.situacao || (SITUACOES_RESGATE as readonly string[]).includes(d.situacao),
    'Situação inválida.',
  );
});
