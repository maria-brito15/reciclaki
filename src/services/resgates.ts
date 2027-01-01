// src/services/resgates.ts
import type { Sessao } from '@/lib/auth';
import { recompensaDto, resgateDto } from '@/lib/dto';
import { erro } from '@/lib/erros';
import { ehParticipante } from '@/lib/perfis';
import { emTransacao, restheart, type Documento } from '@/lib/restheart';
import { comRetentativa, proximoCodigo as gerarCodigo } from '@/lib/sequencial';
import { ObjectId, Recompensa, Resgate, type IRecompensa, type IResgate } from '@/models';
import type { ResgatarEntrada } from '@/schemas/resgates';
import type {
  Recompensa as RecompensaApi,
  Resgate as ResgateApi,
  ResgateCriado,
  ResgateDoGestor,
} from '@/types/api';

export const JANELA_DUPLICIDADE_MS = 10_000;
const ESPERA_BASE_MS = 40;

const esperar = (ms: number) => new Promise<void>((resolver) => setTimeout(resolver, ms));

export interface DependenciasResgate {
  agora?: () => Date;
  proximoCodigo?: (ano: number, salto: number) => Promise<string>;
}

function paraData(valor: unknown): Date {
  return valor instanceof Date ? valor : new Date(String(valor));
}

function normalizarRecompensa(d: Documento): IRecompensa {
  return { ...(d as unknown as IRecompensa), dataValidade: paraData(d.dataValidade) };
}

function normalizarResgate(d: Documento): IResgate {
  return { ...(d as unknown as IResgate), dataHora: paraData(d.dataHora) };
}

function objectIdDaSessao(sessao: Sessao): ObjectId {
  try {
    return new ObjectId(sessao.id);
  } catch {
    throw erro('NAO_AUTENTICADO');
  }
}

export async function proximoCodigoResgate(ano: number, salto = 0): Promise<string> {
  return gerarCodigo('resgates', 'codigo', 'RES', { ano, salto });
}

export async function listarRecompensas(agora: Date = new Date()): Promise<RecompensaApi[]> {
  const recompensas = await Recompensa.listar();

  return recompensas.map((r) =>
    recompensaDto(normalizarRecompensa(r as unknown as Documento), agora),
  );
}

export async function listarMeusResgates(sessao: Sessao): Promise<ResgateApi[]> {
  const usuarioId = objectIdDaSessao(sessao);
  const [resgates, recompensas] = await Promise.all([
    restheart.listarFiltrado('resgates', { filtro: { usuarioId }, ordenar: { dataHora: -1 } }),
    Recompensa.listar(),
  ]);
  const descricoes = new Map(recompensas.map((r) => [String(r._id), r.descricao]));

  return resgates.map((r) =>
    resgateDto(normalizarResgate(r), descricoes.get(String(r.recompensaId)) ?? ''),
  );
}

export async function resgatar(
  sessao: Sessao,
  entrada: ResgatarEntrada,
  dependencias: DependenciasResgate = {},
): Promise<ResgateCriado> {
  const { agora = () => new Date(), proximoCodigo = proximoCodigoResgate } = dependencias;

  if (!ehParticipante(sessao.perfil)) throw erro('PERFIL_NAO_PERMITIDO');

  const usuarioId = objectIdDaSessao(sessao);
  const recompensaId = new ObjectId(entrada.recompensaId);
  const documento = await restheart.obter('recompensas', recompensaId.toString());

  if (!documento) throw erro('NAO_ENCONTRADO', 'Recompensa não encontrada.');

  const recompensa = normalizarRecompensa(documento);
  const instante = agora();

  if (recompensa.dataValidade.getTime() <= instante.getTime()) throw erro('RECOMPENSA_VENCIDA');

  const custo = recompensa.custoPontos;

  let tentativa = 0;

  return comRetentativa(async () => {
    if (tentativa++ > 0) await esperar(Math.random() * ESPERA_BASE_MS * 2 ** tentativa);

    const salto = tentativa > 1 ? Math.floor(Math.random() * 4 ** (tentativa - 1)) : 0;
    const codigo = await proximoCodigo(instante.getUTCFullYear(), salto);

    return emTransacao(async (tx) => {
      const debito = await tx.atualizarCondicional(
        'usuarios',
        { _id: usuarioId, saldoPontos: { $gte: custo } },
        { $inc: { saldoPontos: -custo } },
      );
      const recentes = await tx.listar('resgates', {
        filtro: {
          usuarioId,
          recompensaId,
          dataHora: { $gte: new Date(instante.getTime() - JANELA_DUPLICIDADE_MS) },
        },
        limite: 1,
      });

      if (recentes.length > 0) throw erro('RESGATE_DUPLICADO');

      if (debito.modificados !== 1) {
        if (!(await tx.obter('usuarios', usuarioId.toString())))
          throw erro('NAO_ENCONTRADO', 'Usuário não encontrado.');

        throw erro('SALDO_INSUFICIENTE');
      }

      const novo = {
        usuarioId,
        recompensaId,
        dataHora: instante,
        pontosUtilizados: custo,
        codigo,
        situacao: 'DISPONIVEL' as const,
      };

      Resgate.validar(novo);

      const criado = await tx.criar('resgates', novo);
      const usuario = await tx.obter('usuarios', usuarioId.toString());
      const saldoPontos = usuario?.saldoPontos;

      if (typeof saldoPontos !== 'number')
        throw new Error('Saldo do usuário ilegível após débito.');

      return {
        resgate: resgateDto(normalizarResgate({ ...novo, ...criado }), recompensa.descricao),
        saldoPontos,
      };
    });
  });
}

const FORMATO_CODIGO = /^RES-\d{4}-\d{5}$/;
const MENSAGEM_NAO_ENCONTRADO = 'Nenhum resgate encontrado com este código.';

function normalizarCodigo(codigo: string): string | null {
  const limpo = codigo.trim().toUpperCase();

  return FORMATO_CODIGO.test(limpo) ? limpo : null;
}

async function buscarPorCodigo(codigo: string): Promise<IResgate | null> {
  const [documento] = await restheart.listarFiltrado('resgates', {
    filtro: { codigo },
    limite: 1,
  });

  return documento ? normalizarResgate(documento) : null;
}

async function paraResgateDoGestor(resgate: IResgate): Promise<ResgateDoGestor> {
  const [recompensa, usuario] = await Promise.all([
    restheart.obter('recompensas', String(resgate.recompensaId)),
    restheart.obter('usuarios', String(resgate.usuarioId)),
  ]);

  return {
    ...resgateDto(resgate, typeof recompensa?.descricao === 'string' ? recompensa.descricao : ''),
    usuarioNome: typeof usuario?.nome === 'string' ? usuario.nome : '',
  };
}

export async function consultar(codigo: string): Promise<ResgateDoGestor> {
  const normalizado = normalizarCodigo(codigo);
  const resgate = normalizado ? await buscarPorCodigo(normalizado) : null;

  if (!resgate) throw erro('NAO_ENCONTRADO', MENSAGEM_NAO_ENCONTRADO);

  return paraResgateDoGestor(resgate);
}

export async function marcarUtilizado(codigo: string): Promise<ResgateDoGestor> {
  const normalizado = normalizarCodigo(codigo);

  if (!normalizado) throw erro('NAO_ENCONTRADO', MENSAGEM_NAO_ENCONTRADO);

  const { modificados } = await restheart.atualizarCondicional(
    'resgates',
    { codigo: normalizado, situacao: 'DISPONIVEL' },
    { $set: { situacao: 'UTILIZADO' } },
  );
  const resgate = await buscarPorCodigo(normalizado);

  if (!resgate) throw erro('NAO_ENCONTRADO', MENSAGEM_NAO_ENCONTRADO);

  if (modificados !== 1) {
    if (resgate.situacao === 'UTILIZADO') throw erro('RESGATE_JA_UTILIZADO');

    throw new Error(`Resgate ${normalizado} está DISPONIVEL, mas a atualização não o modificou.`);
  }

  return paraResgateDoGestor(resgate);
}
