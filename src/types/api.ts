// src/types/api.ts
import type { Perfil } from '@/lib/perfis';

export type Id = string;
export type Coordenadas = [longitude: number, latitude: number];

export type DiaSemana = 'SEG' | 'TER' | 'QUA' | 'QUI' | 'SEX' | 'SAB' | 'DOM';
export type SituacaoPonto = 'ATIVO' | 'INATIVO';
export type SituacaoResgate = 'DISPONIVEL' | 'UTILIZADO';
export type SituacaoDenuncia =
  'RECEBIDA' | 'ENCAMINHADA_REGIONAL' | 'EQUIPE_DESIGNADA' | 'RESOLVIDA';
export type SituacaoSugestao = 'EM_ANALISE' | 'APROVADA' | 'REJEITADA';

export interface ErroApi {
  erro: { codigo: string; mensagem: string; campos: Record<string, string> };
}

export interface Pagina<T> {
  itens: T[];
  pagina: number;
  limite: number;
  total: number;
}

export interface Endereco {
  logradouro: string;
  numero: string;
  complemento?: string;
  bairro: string;
  cidade: string;
  estado: string;
  cep: string;
}

export interface Usuario {
  id: Id;
  perfil: Perfil;
  nome: string;
  email: string;
  telefone: string;
  cpf: string;
  dataNascimento: string;
  saldoPontos: number;
  organizacaoId: Id | null;
  endereco: Endereco;
  criadoEm: string;
}

export interface Material {
  id: Id;
  nome: string;
  corLixeira: string;
  instrucoesSeparacao: string;
  pontosPorQuilo: number;
  perigoso: boolean;
}

export interface HorarioFuncionamento {
  diasSemana: DiaSemana[];
  horaInicio: string;
  horaFim: string;
}

export interface MaterialAceito {
  tipoMaterialId: Id;
  nome: string;
  corLixeira: string;
  perigoso: boolean;
  capacidadeMaximaKg?: number;
  acumuladoKg?: number;
}

export interface Ponto {
  id: Id;
  nome: string;
  endereco: Endereco;
  telefone: string | null;
  localizacao: Coordenadas;
  horarioFuncionamento: HorarioFuncionamento[];
  situacao: SituacaoPonto;
  aceitaPerigosos: boolean;
  distanciaMetros?: number;
  capacidadeMaximaKg?: number;
  materiaisAceitos: MaterialAceito[];
}

export interface MaterialComPontos extends Material {
  pontos: Ponto[];
}

export interface ItemDescarte {
  tipoMaterialId: Id;
  nome: string;
  pesoKg: number;
  unidades?: number;
  pontosPorQuiloAplicado: number;
}

export interface Descarte {
  id: Id;
  pontoColetaId: Id;
  pontoNome: string;
  dataHora: string;
  pontosGerados: number;
  situacao: 'REALIZADO';
  observacoes?: string;
  fotoComprovanteUrl?: string;
  itens: ItemDescarte[];
}

export interface DescarteCriado {
  descarte: Descarte;
  pontosGerados: number;
  saldoPontos: number;
}

export interface Recompensa {
  id: Id;
  descricao: string;
  custoPontos: number;
  dataValidade: string;
  vencida: boolean;
}

export interface Resgate {
  id: Id;
  recompensaId: Id;
  descricao: string;
  dataHora: string;
  pontosUtilizados: number;
  codigo: string;
  situacao: SituacaoResgate;
}

export interface ResgateCriado {
  resgate: Resgate;
  saldoPontos: number;
}

export interface ResgateDoGestor extends Resgate {
  usuarioNome: string;
}

export interface HistoricoDenuncia {
  situacao: SituacaoDenuncia;
  dataHora: string;
  fotoUrl?: string;
}

export interface Denuncia {
  id: Id;
  protocolo: string;
  localizacao: Coordenadas;
  fotoUrl: string;
  descricao: string;
  situacao: SituacaoDenuncia;
  historico: HistoricoDenuncia[];
  criadoEm: string;
  usuarioNome?: string;
}

export interface DenunciaResumoGestor {
  id: Id;
  protocolo: string;
  situacao: SituacaoDenuncia;
  descricao: string;
  localizacao: Coordenadas;
  fotoUrl: string;
  atualizadoEm: string;
  usuarioNome: string | null;
}

export interface DenunciaGestor extends Omit<Denuncia, 'usuarioNome'> {
  usuarioNome: string | null;
}

export interface Sugestao {
  id: Id;
  localizacao: Coordenadas;
  fotoUrl: string;
  descricao: string;
  situacao: SituacaoSugestao;
  demandaPopular: boolean;
  totalApoios: number;
  apoiadaPorMim: boolean;
  minha: boolean;
  criadoEm: string;
}

export interface ApoioRegistrado {
  totalApoios: number;
  demandaPopular: boolean;
}

export interface ItemRecolhimento {
  tipoMaterialId: Id;
  nome: string;
  pesoKg: number;
}

export interface Recolhimento {
  id: Id;
  pontoColetaId: Id;
  pontoNome: string;
  organizacaoId: Id;
  organizacaoNome: string;
  dataHora: string;
  pesoTotalKg: number;
  placaVeiculo?: string;
  nomeResponsavel?: string;
  situacao: 'REALIZADO';
  itens: ItemRecolhimento[];
}

export interface OcupacaoMaterial {
  tipoMaterialId: Id;
  nome: string;
  acumuladoKg: number;
  capacidadeMaximaKg: number;
  percentual: number;
  alerta: boolean;
}

export interface OcupacaoPonto {
  pontoId: Id;
  nome: string;
  situacao: SituacaoPonto;
  acumuladoKg: number;
  capacidadeMaximaKg: number;
  percentual: number;
  alerta: boolean;
  materiais: OcupacaoMaterial[];
}

export interface TotaisMovimentacao {
  quantidade: number;
  totalKg: number;
}

export interface ResumoMovimentacao {
  descartes: TotaisMovimentacao;
  recolhimentos: TotaisMovimentacao;
}

export interface ListaRecolhimentos extends Pagina<Recolhimento> {
  resumo: ResumoMovimentacao;
}

export interface Painel {
  descartes: { totalKg: number; porPerfil: { CIDADAO: number; CATADOR: number } };
  recolhimentos: { totalKg: number };
  denunciasResolvidas: number;
  pontosAtivos: number;
  atualizadoEm: string;
}

export interface OrganizacaoResumo {
  id: Id;
  razaoSocial: string;
}

export interface OrganizacaoParaRecolhimento extends OrganizacaoResumo {
  materiaisProcessadosIds: Id[];
}

export interface OpcoesRecolhimento {
  pontos: OcupacaoPonto[];
  organizacoes: OrganizacaoParaRecolhimento[];
}
