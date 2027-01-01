// src/services/sugestoes.ts
import { conectar } from '@/lib/db';
import { sugestaoDto } from '@/lib/dto';
import { config } from '@/lib/config';
import type { Sessao } from '@/lib/auth';
import { ehChaveDuplicada, erro } from '@/lib/erros';
import { distanciaEmMetros, limitarRaio, paraGeoPoint, type Coordenadas } from '@/lib/geo';
import { restheart } from '@/lib/restheart';
import { calcularSkip, paginar, type PaginaDeResultados } from '@/lib/paginacao';
import { ehParticipante, type Perfil } from '@/lib/perfis';
import { ApoioSugestao, ObjectId, SugestaoPonto, type ISugestaoPonto, type Id } from '@/models';
import type {
  CriarSugestaoEntrada,
  ListarSugestoesFiltro,
  ModerarSugestaoEntrada,
} from '@/schemas/sugestoes';
import type { ApoioRegistrado, Sugestao } from '@/types/api';

function idTexto(valor: unknown): string {
  if (typeof valor === 'string') return valor;
  if (valor && typeof valor === 'object' && '$oid' in valor) {
    return String((valor as { $oid: unknown }).$oid);
  }

  return String(valor);
}

function dataNormalizada(valor: unknown): Date {
  if (valor instanceof Date) return valor;

  if (valor && typeof valor === 'object' && '$date' in valor) {
    const data = (valor as { $date: unknown }).$date;

    if (typeof data === 'number') return new Date(data);

    if (typeof data === 'string') return new Date(data);

    if (data && typeof data === 'object' && '$numberLong' in data) {
      return new Date(Number((data as { $numberLong: string }).$numberLong));
    }
  }

  return new Date(String(valor));
}

function normalizarSugestao(s: ISugestaoPonto): ISugestaoPonto {
  return {
    ...s,
    criadoEm: dataNormalizada(s.criadoEm),
    usuarioId: idTexto(s.usuarioId) as Id,
    _id: idTexto(s._id) as Id,
  };
}

export function limiteDemandaPopular(): number {
  return config.limiteDemandaPopular;
}

/** Os ids podem ter sido gravados como ObjectId ou texto; o filtro aceita as duas formas. */
function idsParaFiltro(ids: Id[]): (ObjectId | string)[] {
  return ids
    .map(idTexto)
    .flatMap((id) => (/^[a-f\d]{24}$/i.test(id) ? [new ObjectId(id), id] : [id]));
}

export async function contarApoios(sugestaoIds: Id[]): Promise<Map<string, number>> {
  if (sugestaoIds.length === 0) return new Map();

  const apoios = await restheart.listarTodos('apoiosSugestoes', {
    filtro: { sugestaoPontoId: { $in: idsParaFiltro(sugestaoIds) } },
    projecao: { sugestaoPontoId: 1 },
  });
  const totais = new Map<string, number>();

  for (const apoio of apoios) {
    const id = idTexto(apoio.sugestaoPontoId);

    totais.set(id, (totais.get(id) ?? 0) + 1);
  }

  return totais;
}

export async function sugestoesApoiadasPor(
  usuarioId: string,
  sugestaoIds: Id[],
): Promise<Set<string>> {
  if (sugestaoIds.length === 0) return new Set();

  const apoios = await restheart.listarTodos('apoiosSugestoes', {
    filtro: {
      usuarioId: { $in: idsParaFiltro([usuarioId as Id]) },
      sugestaoPontoId: { $in: idsParaFiltro(sugestaoIds) },
    },
    projecao: { sugestaoPontoId: 1 },
  });

  return new Set(apoios.map((apoio) => idTexto(apoio.sugestaoPontoId)));
}

function paraSugestao(
  s: ISugestaoPonto,
  extras: { totalApoios: number; apoiadaPorMim: boolean; minha: boolean },
): Sugestao {
  return sugestaoDto(normalizarSugestao(s), extras) as Sugestao;
}

async function montarDtos(usuarioId: string, sugestoes: ISugestaoPonto[]): Promise<Sugestao[]> {
  const ids = sugestoes.map((s) => s._id);
  const [totais, apoiadas] = await Promise.all([
    contarApoios(ids),
    sugestoesApoiadasPor(usuarioId, ids),
  ]);

  return sugestoes.map((s) =>
    paraSugestao(s, {
      totalApoios: totais.get(idTexto(s._id)) ?? 0,
      apoiadaPorMim: apoiadas.has(idTexto(s._id)),
      minha: idTexto(s.usuarioId) === usuarioId,
    }),
  );
}

export async function criarSugestao(
  usuario: { id: string; perfil: Perfil },
  entrada: CriarSugestaoEntrada,
): Promise<Sugestao> {
  await conectar();

  const sugestao = await SugestaoPonto.create({
    usuarioId: usuario.id,
    localizacao: paraGeoPoint(entrada.localizacao),
    fotoUrl: entrada.fotoUrl,
    descricao: entrada.descricao,
    situacao: 'EM_ANALISE',
    demandaPopular: false,
    criadoEm: new Date(),
  });

  return paraSugestao(sugestao, { totalApoios: 0, apoiadaPorMim: false, minha: true });
}

export async function listarSugestoes(
  usuarioId: string,
  filtro: ListarSugestoesFiltro,
): Promise<PaginaDeResultados<Sugestao>> {
  await conectar();

  let sugestoes = (await SugestaoPonto.listar())
    .map(normalizarSugestao)
    .filter((s) => s.situacao === 'EM_ANALISE');

  if (filtro.lat !== undefined && filtro.lng !== undefined) {
    const centro: Coordenadas = [filtro.lng, filtro.lat];
    const raio = limitarRaio(filtro.raio);

    sugestoes = sugestoes.filter(
      (s) => distanciaEmMetros(s.localizacao.coordinates as Coordenadas, centro) <= raio,
    );
  }

  sugestoes.sort((a, b) => {
    const porData = dataNormalizada(b.criadoEm).getTime() - dataNormalizada(a.criadoEm).getTime();

    return porData || idTexto(b._id).localeCompare(idTexto(a._id));
  });

  const total = sugestoes.length;
  const pagina = sugestoes.slice(calcularSkip(filtro), calcularSkip(filtro) + filtro.limite);

  return paginar(await montarDtos(usuarioId, pagina), total, filtro);
}

export async function buscarSugestao(usuarioId: string, id: string): Promise<Sugestao> {
  await conectar();

  if (!/^[a-f\d]{24}$/i.test(id)) throw erro('NAO_ENCONTRADO');

  const encontrada = await SugestaoPonto.obterPorId(id);

  if (!encontrada) throw erro('NAO_ENCONTRADO');

  const sugestao = normalizarSugestao(encontrada);
  const [dto] = await montarDtos(usuarioId, [sugestao]);

  return dto!;
}

export async function obterSugestao(sessao: Pick<Sessao, 'id'>, id: string): Promise<Sugestao> {
  return buscarSugestao(sessao.id, id);
}

export async function apoiarSugestao(sessao: Sessao, id: string): Promise<ApoioRegistrado> {
  if (!ehParticipante(sessao.perfil)) throw erro('PERFIL_NAO_PERMITIDO');
  if (!/^[a-f\d]{24}$/i.test(id)) throw erro('NAO_ENCONTRADO', 'Sugestão não encontrada.');

  await conectar();

  const sugestao = await SugestaoPonto.obterPorId(id);

  if (!sugestao) throw erro('NAO_ENCONTRADO', 'Sugestão não encontrada.');
  if (sugestao.situacao !== 'EM_ANALISE') throw erro('SUGESTAO_NAO_ABERTA');
  if (idTexto(sugestao.usuarioId) === sessao.id) throw erro('AUTOR_NAO_APOIA');

  try {
    await ApoioSugestao.create({
      sugestaoPontoId: new ObjectId(id) as unknown as Id,
      usuarioId: new ObjectId(sessao.id) as unknown as Id,
      criadoEm: new Date(),
    });
  } catch (e) {
    if (ehChaveDuplicada(e)) throw erro('JA_APOIOU');
    throw e;
  }

  const oid = new ObjectId(id);
  const totalApoios = await restheart.contar('apoiosSugestoes', {
    sugestaoPontoId: { $in: [oid, id] },
  });
  let demandaPopular = sugestao.demandaPopular;

  if (totalApoios >= limiteDemandaPopular()) {
    await restheart.atualizarCondicional(
      'sugestoesPontos',
      { _id: oid, demandaPopular: false },
      { $set: { demandaPopular: true } },
    );
    demandaPopular = true;
  }

  return { totalApoios, demandaPopular };
}

const MENSAGEM_NAO_ENCONTRADA = 'Sugestão não encontrada.';

export async function listarSugestoesGestor(gestorId: string): Promise<Sugestao[]> {
  await conectar();

  const sugestoes = (await SugestaoPonto.listar()).map(normalizarSugestao);

  sugestoes.sort((a, b) => {
    const emAnaliseA = a.situacao === 'EM_ANALISE' ? 0 : 1;
    const emAnaliseB = b.situacao === 'EM_ANALISE' ? 0 : 1;

    if (emAnaliseA !== emAnaliseB) return emAnaliseA - emAnaliseB;

    return (
      b.criadoEm.getTime() - a.criadoEm.getTime() || idTexto(b._id).localeCompare(idTexto(a._id))
    );
  });

  const dtos = await montarDtos(gestorId, sugestoes);
  const limite = limiteDemandaPopular();

  return dtos.map((dto) => ({
    ...dto,
    demandaPopular: dto.demandaPopular || dto.totalApoios >= limite,
  }));
}

export async function moderarSugestao(
  gestorId: string,
  id: string,
  { decisao }: ModerarSugestaoEntrada,
): Promise<Sugestao> {
  await conectar();

  if (!/^[a-f\d]{24}$/i.test(id)) throw erro('NAO_ENCONTRADO', MENSAGEM_NAO_ENCONTRADA);

  const { modificados } = await restheart.atualizarCondicional(
    'sugestoesPontos',
    { _id: new ObjectId(id), situacao: 'EM_ANALISE' },
    { $set: { situacao: decisao } },
  );
  const sugestao = await SugestaoPonto.obterPorId(id);

  if (!sugestao) throw erro('NAO_ENCONTRADO', MENSAGEM_NAO_ENCONTRADA);

  if (modificados !== 1) {
    if (sugestao.situacao !== 'EM_ANALISE') {
      throw erro('TRANSICAO_INVALIDA', 'Esta sugestão já foi decidida.');
    }

    throw new Error(`Sugestão ${id} está EM_ANALISE, mas a atualização não a modificou.`);
  }

  const [dto] = await montarDtos(gestorId, [normalizarSugestao(sugestao)]);

  return dto!;
}
