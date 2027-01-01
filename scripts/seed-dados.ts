// scripts/seed-dados.ts
import { readFileSync } from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { parse, printParseErrorCode, type ParseError } from 'jsonc-parser';
import { ObjectId } from '@/models/comum';
import type { NomeColecao } from '@/models';

export type DocumentoSeed = Record<string, unknown>;
export type DadosSeed = Record<NomeColecao, DocumentoSeed[]>;

export const CAMINHO_JSONC = path.resolve(process.cwd(), 'data/database_model.json');
export const TOTAL_DE_DOCUMENTOS = 22;

const CAMPOS_DE_DATA = new Set([
  'dataHora',
  'criadoEm',
  'dataNascimento',
  'dataValidade',
  'dataInstalacao',
]);

const ehObjectId = (valor: string): boolean => /^[a-f\d]{24}$/i.test(valor);
const ehCampoDeId = (chave: string): boolean =>
  chave === '_id' || chave.endsWith('Id') || chave.endsWith('Ids');

export function converter(valor: unknown, chave = ''): unknown {
  if (Array.isArray(valor)) return valor.map((item) => converter(item, chave));
  if (valor !== null && typeof valor === 'object') {
    return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, converter(v, k)]));
  }
  if (typeof valor === 'string') {
    if (ehCampoDeId(chave) && ehObjectId(valor)) return new ObjectId(valor);
    if (CAMPOS_DE_DATA.has(chave)) {
      const data = new Date(valor);

      if (Number.isNaN(data.getTime())) throw new Error(`Data inválida em "${chave}": ${valor}`);

      return data;
    }
  }

  return valor;
}

export function lerJsonc(caminho: string = CAMINHO_JSONC): Record<string, DocumentoSeed[]> {
  const erros: ParseError[] = [];
  const bruto = parse(readFileSync(caminho, 'utf-8'), erros, { allowTrailingComma: true });

  if (erros.length > 0) {
    const detalhe = erros
      .map((e) => `${printParseErrorCode(e.error)} na posição ${e.offset}`)
      .join('; ');
    throw new Error(`JSONC inválido (${caminho}): ${detalhe}`);
  }

  return converter(bruto) as Record<string, DocumentoSeed[]>;
}

const id = (sufixo: string) => new ObjectId(`665f0000000000000000${sufixo}`);

function extras(): Partial<DadosSeed> {
  const materiais = [
    {
      sufixo: '0203',
      nome: 'Plástico',
      cor: 'VERMELHO',
      pontos: 3,
      perigoso: false,
      chaves: ['plastico', 'garrafa', 'pet', 'embalagem'],
    },
    {
      sufixo: '0204',
      nome: 'Vidro',
      cor: 'VERDE',
      pontos: 1,
      perigoso: false,
      chaves: ['vidro', 'garrafa de vidro', 'frasco'],
    },
    {
      sufixo: '0205',
      nome: 'Metal',
      cor: 'AMARELO',
      pontos: 4,
      perigoso: false,
      chaves: ['metal', 'lata', 'latas', 'aluminio'],
    },
    {
      sufixo: '0206',
      nome: 'Óleo de cozinha',
      cor: 'MARROM',
      pontos: 5,
      perigoso: false,
      chaves: ['oleo', 'oleo de cozinha', 'oleo usado'],
    },
    {
      sufixo: '0207',
      nome: 'Eletrônicos',
      cor: 'LARANJA',
      pontos: 8,
      perigoso: true,
      chaves: ['eletronico', 'eletronicos', 'celular', 'carregador'],
    },
  ];

  return {
    tiposMateriais: materiais.map((m) => ({
      _id: id(m.sufixo),
      nome: m.nome,
      corLixeira: m.cor,
      instrucoesSeparacao: `Separe ${m.nome.toLowerCase()} limpo e seco antes de levar ao ponto.`,
      pontosPorQuilo: m.pontos,
      perigoso: m.perigoso,
      palavrasChave: m.chaves,
    })),

    pontosColeta: [
      {
        _id: id('0302'),
        nome: 'Ecoponto Barreiro (desativado)',
        endereco: {
          logradouro: 'Rua do Barreiro',
          numero: '300',
          bairro: 'Barreiro',
          cidade: 'Belo Horizonte',
          estado: 'MG',
          cep: '30640-010',
        },
        localizacao: { type: 'Point', coordinates: [-44.0227, -19.9754] },
        horarioFuncionamento: [
          { diasSemana: ['SEG', 'QUA', 'SEX'], horaInicio: '09:00', horaFim: '16:00' },
        ],
        capacidadeMaximaKg: 800,
        situacao: 'INATIVO',
        aceitaPerigosos: true,
        dataInstalacao: new Date('2025-03-01T00:00:00Z'),
        materiaisAceitos: materiais.map((m) => ({
          tipoMaterialId: id(m.sufixo),
          capacidadeMaximaKg: 200,
          acumuladoKg: 0,
        })),
      },
    ],

    recompensas: [
      {
        _id: id('0602'),
        descricao: 'Ingresso de cinema (promoção encerrada)',
        custoPontos: 30,
        dataValidade: new Date('2026-06-30T23:59:59Z'),
      },
    ],
  };
}

/** Fim do ano seguinte: a recompensa de demonstração continua resgatável em qualquer data de carga. */
export function validadeDeDemonstracao(agora: Date): Date {
  return new Date(Date.UTC(agora.getUTCFullYear() + 1, 11, 31, 23, 59, 59));
}

export async function montarSeed(senha: string, agora: Date = new Date()): Promise<DadosSeed> {
  const base = lerJsonc();
  const senhaHash = await bcrypt.hash(senha, 10);
  const adicionais = extras();
  const colecoes = [
    'tiposMateriais',
    'organizacoes',
    'usuarios',
    'pontosColeta',
    'descartes',
    'recompensas',
    'resgates',
    'recolhimentos',
    'denuncias',
    'sugestoesPontos',
    'apoiosSugestoes',
  ] as const satisfies readonly NomeColecao[];

  const dados = {} as DadosSeed;

  for (const nome of colecoes) {
    dados[nome] = [...(base[nome] ?? []), ...(adicionais[nome] ?? [])];
  }
  dados.usuarios = dados.usuarios.map((usuario) => ({ ...usuario, senhaHash }));

  // A recompensa extra é vencida de propósito; só as do modelo precisam estar válidas.
  const doModelo = new Set((base.recompensas ?? []).map((r) => String(r._id)));

  dados.recompensas = dados.recompensas.map((recompensa) =>
    doModelo.has(String(recompensa._id))
      ? { ...recompensa, dataValidade: validadeDeDemonstracao(agora) }
      : recompensa,
  );

  return dados;
}

export function contarDocumentos(dados: DadosSeed): number {
  return Object.values(dados).reduce((total, docs) => total + docs.length, 0);
}
