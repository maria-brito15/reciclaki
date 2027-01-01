// src/models/pontos-coleta.ts
import { ModeloRestHeart, exigir, numero, texto } from './repository';
import {
  DIAS_SEMANA,
  REGEX_HORA,
  SITUACOES_PONTO,
  validarEndereco,
  validarGeoPoint,
  type DiaSemana,
  type IEndereco,
  type IGeoPoint,
  type Id,
  type SituacaoPonto,
} from './comum';
export interface IHorarioFuncionamento {
  diasSemana: DiaSemana[];
  horaInicio: string;
  horaFim: string;
}
export interface IMaterialAceito {
  tipoMaterialId: Id;
  capacidadeMaximaKg: number;
  acumuladoKg: number;
}
export interface IPontoColeta {
  _id: Id;
  nome: string;
  endereco: IEndereco;
  telefone?: string;
  localizacao: IGeoPoint;
  horarioFuncionamento: IHorarioFuncionamento[];
  capacidadeMaximaKg: number;
  situacao: SituacaoPonto;
  aceitaPerigosos: boolean;
  dataInstalacao: Date;
  materiaisAceitos: IMaterialAceito[];
}
export const PontoColeta = new ModeloRestHeart<IPontoColeta>('pontosColeta', (d) => {
  exigir(texto(d.nome), 'nome é obrigatório.');
  exigir(d.endereco, 'endereco é obrigatório.');
  validarEndereco(d.endereco);
  exigir(d.localizacao, 'localizacao é obrigatória.');
  validarGeoPoint(d.localizacao);
  exigir(numero(d.capacidadeMaximaKg) && d.capacidadeMaximaKg >= 0, 'capacidadeMaximaKg inválida.');
  exigir(
    !d.situacao || (SITUACOES_PONTO as readonly string[]).includes(d.situacao),
    'Situação inválida.',
  );
  for (const h of d.horarioFuncionamento ?? [])
    exigir(
      REGEX_HORA.test(h.horaInicio) &&
        REGEX_HORA.test(h.horaFim) &&
        h.diasSemana.every((dia) => (DIAS_SEMANA as readonly string[]).includes(dia)),
      'Horário de funcionamento inválido.',
    );
});
