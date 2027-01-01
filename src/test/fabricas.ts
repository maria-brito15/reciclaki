// src/test/fabricas.ts
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { Id } from '@/models/comum';
import {
  ObjectId,
  Organizacao,
  PontoColeta,
  Recompensa,
  Resgate,
  TipoMaterial,
  Usuario,
  type IOrganizacao,
  type IPontoColeta,
  type IRecompensa,
  type IResgate,
  type ITipoMaterial,
  type IUsuario,
} from '@/models';
import { CENTRO_BH } from '@/lib/geo';

export const SENHA_DE_TESTE = 'senha-teste-123';

export const novoId = (): string => randomBytes(12).toString('hex');

let contador = 0;
const proximo = () => ++contador;

function digitoVerificador(base: number[]): number {
  const soma = base.reduce((acc, d, i) => acc + d * (base.length + 1 - i), 0);
  const resto = (soma * 10) % 11;

  return resto === 10 ? 0 : resto;
}

export function cpfValido(): string {
  const base = String(100_000_000 + proximo() * 7919)
    .slice(0, 9)
    .split('')
    .map(Number);
  const d1 = digitoVerificador(base);
  const d2 = digitoVerificador([...base, d1]);

  return [...base, d1, d2].join('');
}

const enderecoPadrao = {
  logradouro: 'Rua da Reciclagem',
  numero: '100',
  bairro: 'Centro',
  cidade: 'Belo Horizonte',
  estado: 'MG',
  cep: '30110000',
};

export async function criarUsuario(sobrescrever: Partial<IUsuario> & { senha?: string } = {}) {
  const { senha = SENHA_DE_TESTE, ...resto } = sobrescrever;
  const n = proximo();

  return Usuario.create({
    perfil: 'CIDADAO',
    nome: `Usuário ${n}`,
    cpf: cpfValido(),
    email: `usuario${n}@teste.com`,
    senhaHash: await bcrypt.hash(senha, 4),
    telefone: '31999990000',
    dataNascimento: new Date('1990-01-01'),
    saldoPontos: 0,
    endereco: enderecoPadrao,
    ...resto,
    criadoEm: resto.criadoEm ?? new Date(),
  });
}

export async function criarTipoMaterial(sobrescrever: Partial<ITipoMaterial> = {}) {
  const n = proximo();

  return TipoMaterial.create({
    nome: `Material ${n}`,
    corLixeira: 'AZUL',
    instrucoesSeparacao: 'Separe limpo e seco.',
    pontosPorQuilo: 10,
    perigoso: false,
    palavrasChave: [],
    ...sobrescrever,
  });
}

export async function criarPontoColeta(
  tiposMateriaisIds: Id[],
  sobrescrever: Partial<IPontoColeta> = {},
) {
  const n = proximo();

  return PontoColeta.create({
    nome: `Ponto ${n}`,
    endereco: enderecoPadrao,
    localizacao: { type: 'Point', coordinates: [CENTRO_BH.lng, CENTRO_BH.lat] },
    horarioFuncionamento: [
      { diasSemana: ['SEG', 'TER', 'QUA', 'QUI', 'SEX'], horaInicio: '08:00', horaFim: '17:00' },
    ],
    capacidadeMaximaKg: 500,
    situacao: 'ATIVO',
    aceitaPerigosos: false,
    dataInstalacao: new Date('2025-01-01'),
    materiaisAceitos: tiposMateriaisIds.map((tipoMaterialId) => ({
      tipoMaterialId,
      capacidadeMaximaKg: 100,
      acumuladoKg: 0,
    })),
    ...sobrescrever,
  });
}

export async function criarRecompensa(sobrescrever: Partial<IRecompensa> = {}) {
  const n = proximo();

  return Recompensa.create({
    descricao: `Recompensa ${n}`,
    custoPontos: 15,
    dataValidade: new Date('2099-12-31T23:59:59Z'),
    ...sobrescrever,
  });
}

export async function criarResgate(sobrescrever: Partial<IResgate> = {}) {
  const usuarioId = sobrescrever.usuarioId ?? (await criarUsuario())._id;
  const recompensa = sobrescrever.recompensaId ? null : await criarRecompensa();
  const recompensaId = sobrescrever.recompensaId ?? recompensa!._id;
  const dataHora = sobrescrever.dataHora ?? new Date();
  const codigo =
    sobrescrever.codigo ?? `RES-${dataHora.getUTCFullYear()}-${String(proximo()).padStart(5, '0')}`;

  return Resgate.create({
    pontosUtilizados: recompensa?.custoPontos ?? 15,
    ...sobrescrever,
    usuarioId: new ObjectId(String(usuarioId)),
    recompensaId: new ObjectId(String(recompensaId)),
    dataHora,
    codigo,
    situacao: sobrescrever.situacao ?? 'DISPONIVEL',
  });
}

export async function criarOrganizacao(
  materiaisProcessadosIds: Id[],
  sobrescrever: Partial<IOrganizacao> = {},
) {
  const n = proximo();

  return Organizacao.create({
    tipoOrganizacao: 'COOPERATIVA',
    razaoSocial: `Cooperativa ${n}`,
    cnpj: String(n).padStart(14, '0'),
    nomeContato: `Contato ${n}`,
    telefone: '3133334444',
    email: `cooperativa${n}@teste.com`,
    endereco: enderecoPadrao,
    materiaisProcessadosIds,
    ...sobrescrever,
  });
}
