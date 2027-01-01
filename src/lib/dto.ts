// src/lib/dto.ts
import type {
  IDenuncia,
  IDescarte,
  IEndereco,
  IGeoPoint,
  IPontoColeta,
  IRecolhimento,
  IRecompensa,
  IResgate,
  ISugestaoPonto,
  ITipoMaterial,
  IUsuario,
} from '@/models';
import { mascararCpf } from './documentos';

type ComToString = { toString(): string };

export const idDe = (valor: ComToString): string => valor.toString();
export const iso = (data: Date): string => data.toISOString();
export const dataSimples = (data: Date): string => data.toISOString().slice(0, 10);

export type NomesPorId = ReadonlyMap<string, string>;

export function usuarioPublico(u: IUsuario) {
  return {
    id: idDe(u._id),
    perfil: u.perfil,
    nome: u.nome,
    email: u.email,
    telefone: u.telefone,
    cpf: mascararCpf(u.cpf),
    dataNascimento: dataSimples(u.dataNascimento),
    saldoPontos: u.saldoPontos,
    organizacaoId: u.organizacaoId ? idDe(u.organizacaoId) : null,
    endereco: u.endereco as IEndereco,
    criadoEm: iso(u.criadoEm),
  };
}

export function materialDto(m: ITipoMaterial) {
  return {
    id: idDe(m._id),
    nome: m.nome,
    corLixeira: m.corLixeira,
    instrucoesSeparacao: m.instrucoesSeparacao,
    pontosPorQuilo: m.pontosPorQuilo,
    perigoso: m.perigoso,
  };
}

export interface OpcoesPontoDto {
  gestor?: boolean;

  distanciaMetros?: number;
}

export function pontoDto(
  p: IPontoColeta,
  materiais: ReadonlyMap<string, ITipoMaterial>,
  { gestor = false, distanciaMetros }: OpcoesPontoDto = {},
) {
  return {
    id: idDe(p._id),
    nome: p.nome,
    endereco: p.endereco as IEndereco,
    telefone: p.telefone ?? null,
    localizacao: p.localizacao.coordinates as IGeoPoint['coordinates'],
    horarioFuncionamento: p.horarioFuncionamento,
    situacao: p.situacao,
    aceitaPerigosos: p.aceitaPerigosos,
    ...(distanciaMetros !== undefined ? { distanciaMetros: Math.round(distanciaMetros) } : {}),
    ...(gestor ? { capacidadeMaximaKg: p.capacidadeMaximaKg } : {}),
    materiaisAceitos: p.materiaisAceitos.map((aceito) => {
      const material = materiais.get(idDe(aceito.tipoMaterialId));

      return {
        tipoMaterialId: idDe(aceito.tipoMaterialId),
        nome: material?.nome ?? '',
        corLixeira: material?.corLixeira ?? '',
        perigoso: material?.perigoso ?? false,
        ...(gestor
          ? { capacidadeMaximaKg: aceito.capacidadeMaximaKg, acumuladoKg: aceito.acumuladoKg }
          : {}),
      };
    }),
  };
}

export function descarteDto(d: IDescarte, pontoNome: string, nomesMateriais: NomesPorId) {
  return {
    id: idDe(d._id),
    pontoColetaId: idDe(d.pontoColetaId),
    pontoNome,
    dataHora: iso(d.dataHora),
    pontosGerados: d.pontosGerados,
    situacao: d.situacao,
    ...(d.observacoes ? { observacoes: d.observacoes } : {}),
    ...(d.fotoComprovanteUrl ? { fotoComprovanteUrl: d.fotoComprovanteUrl } : {}),
    itens: d.itens.map((item) => ({
      tipoMaterialId: idDe(item.tipoMaterialId),
      nome: nomesMateriais.get(idDe(item.tipoMaterialId)) ?? '',
      pesoKg: item.pesoKg,
      ...(item.unidades !== undefined ? { unidades: item.unidades } : {}),
      pontosPorQuiloAplicado: item.pontosPorQuiloAplicado,
    })),
  };
}

export function recompensaDto(r: IRecompensa, agora: Date = new Date()) {
  return {
    id: idDe(r._id),
    descricao: r.descricao,
    custoPontos: r.custoPontos,
    dataValidade: iso(r.dataValidade),
    vencida: r.dataValidade.getTime() <= agora.getTime(),
  };
}

export function resgateDto(r: IResgate, descricaoRecompensa: string) {
  return {
    id: idDe(r._id),
    recompensaId: idDe(r.recompensaId),
    descricao: descricaoRecompensa,
    dataHora: iso(r.dataHora),
    pontosUtilizados: r.pontosUtilizados,
    codigo: r.codigo,
    situacao: r.situacao,
  };
}

export function denunciaDto(d: IDenuncia, opcoes: { usuarioNome?: string } = {}) {
  return {
    id: idDe(d._id),
    protocolo: d.protocolo,
    localizacao: d.localizacao.coordinates as IGeoPoint['coordinates'],
    fotoUrl: d.fotoUrl,
    descricao: d.descricao,
    situacao: d.situacao,
    historico: d.historico.map((h) => ({
      situacao: h.situacao,
      dataHora: iso(h.dataHora),
      ...(h.fotoUrl ? { fotoUrl: h.fotoUrl } : {}),
    })),
    criadoEm: iso(d.historico[0]?.dataHora ?? new Date(0)),
    ...(opcoes.usuarioNome ? { usuarioNome: opcoes.usuarioNome } : {}),
  };
}

export function sugestaoDto(
  s: ISugestaoPonto,
  extras: { totalApoios: number; apoiadaPorMim: boolean; minha: boolean },
) {
  return {
    id: idDe(s._id),
    localizacao: s.localizacao.coordinates as IGeoPoint['coordinates'],
    fotoUrl: s.fotoUrl,
    descricao: s.descricao,
    situacao: s.situacao,
    demandaPopular: s.demandaPopular,
    totalApoios: extras.totalApoios,
    apoiadaPorMim: extras.apoiadaPorMim,
    criadoEm: iso(s.criadoEm),
    minha: extras.minha,
  };
}

export function recolhimentoDto(
  r: IRecolhimento,
  nomes: { pontoNome: string; organizacaoNome: string; materiais: NomesPorId },
) {
  return {
    id: idDe(r._id),
    pontoColetaId: idDe(r.pontoColetaId),
    pontoNome: nomes.pontoNome,
    organizacaoId: idDe(r.organizacaoId),
    organizacaoNome: nomes.organizacaoNome,
    dataHora: iso(r.dataHora),
    pesoTotalKg: r.pesoTotalKg,
    ...(r.placaVeiculo ? { placaVeiculo: r.placaVeiculo } : {}),
    ...(r.nomeResponsavel ? { nomeResponsavel: r.nomeResponsavel } : {}),
    situacao: r.situacao,
    itens: r.itens.map((item) => ({
      tipoMaterialId: idDe(item.tipoMaterialId),
      nome: nomes.materiais.get(idDe(item.tipoMaterialId)) ?? '',
      pesoKg: item.pesoKg,
    })),
  };
}
