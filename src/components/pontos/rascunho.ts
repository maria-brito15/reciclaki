// src/components/pontos/rascunho.ts
// Estado em edição do formulário de ponto e conversão para a entrada validada pelo schema.
import { paraNumero } from '@/lib/numeros';
import { criarPontoSchema } from '@/schemas/pontos';
import type { DiaSemana, Endereco, Ponto, SituacaoPonto } from '@/types/api';

export interface HorarioRascunho {
  diasSemana: DiaSemana[];
  horaInicio: string;
  horaFim: string;
}

export interface MaterialRascunho {
  tipoMaterialId: string;
  capacidadeMaximaKg: string;
}

export interface Rascunho {
  nome: string;
  telefone: string;
  endereco: Endereco;
  lat: string;
  lng: string;
  capacidadeMaximaKg: string;
  situacao: SituacaoPonto;
  horarios: HorarioRascunho[];
  materiais: MaterialRascunho[];
}

export interface LocalizacaoInicial {
  lat: number;
  lng: number;
}

export type Erros = Record<string, string>;

const ENDERECO_VAZIO: Endereco = {
  logradouro: '',
  numero: '',
  complemento: '',
  bairro: '',
  cidade: 'Belo Horizonte',
  estado: 'MG',
  cep: '',
};

export const HORARIO_PADRAO: HorarioRascunho = {
  diasSemana: ['SEG', 'TER', 'QUA', 'QUI', 'SEX'],
  horaInicio: '08:00',
  horaFim: '17:00',
};

export function rascunhoInicial(ponto?: Ponto, local?: LocalizacaoInicial): Rascunho {
  if (ponto) {
    const [lng, lat] = ponto.localizacao;

    return {
      nome: ponto.nome,
      telefone: ponto.telefone ?? '',
      endereco: { ...ponto.endereco, complemento: ponto.endereco.complemento ?? '' },
      lat: String(lat),
      lng: String(lng),
      capacidadeMaximaKg: String(ponto.capacidadeMaximaKg ?? ''),
      situacao: ponto.situacao,
      horarios: ponto.horarioFuncionamento.map((h) => ({ ...h, diasSemana: [...h.diasSemana] })),
      materiais: ponto.materiaisAceitos.map((m) => ({
        tipoMaterialId: m.tipoMaterialId,
        capacidadeMaximaKg: String(m.capacidadeMaximaKg ?? ''),
      })),
    };
  }

  return {
    nome: '',
    telefone: '',
    endereco: ENDERECO_VAZIO,
    lat: local ? String(local.lat) : '',
    lng: local ? String(local.lng) : '',
    capacidadeMaximaKg: '',
    situacao: 'ATIVO',
    horarios: [{ ...HORARIO_PADRAO, diasSemana: [...HORARIO_PADRAO.diasSemana] }],
    materiais: [],
  };
}

export function montarEntrada(r: Rascunho, editando: boolean): unknown {
  const latitude = paraNumero(r.lat);
  const longitude = paraNumero(r.lng);
  const { complemento, ...endereco } = r.endereco;

  return {
    nome: r.nome,
    endereco: complemento?.trim() ? { ...endereco, complemento } : endereco,

    telefone: r.telefone.trim() || (editando ? '' : undefined),
    localizacao: latitude !== null && longitude !== null ? [longitude, latitude] : undefined,
    horarioFuncionamento: r.horarios,
    capacidadeMaximaKg: paraNumero(r.capacidadeMaximaKg) ?? undefined,
    situacao: r.situacao,
    materiaisAceitos: r.materiais.map((m) => ({
      tipoMaterialId: m.tipoMaterialId,
      capacidadeMaximaKg: paraNumero(m.capacidadeMaximaKg) ?? undefined,
    })),
  };
}

export function errosDoSchema(entrada: unknown): { erros: Erros; valido: boolean } {
  const resultado = criarPontoSchema.safeParse(entrada);

  if (resultado.success) return { erros: {}, valido: true };

  const erros: Erros = {};

  for (const problema of resultado.error.issues) {
    erros[problema.path.join('.') || '_'] ??= problema.message;
  }

  return { erros, valido: false };
}
