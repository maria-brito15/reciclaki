// src/services/denuncias.ts
import type { Sessao } from '@/lib/auth';
import { denunciaDto } from '@/lib/dto';
import { erro } from '@/lib/erros';
import { paraGeoPoint } from '@/lib/geo';
import { paginar, type PaginaDeResultados } from '@/lib/paginacao';
import { ehParticipante } from '@/lib/perfis';
import { restheart, type Documento } from '@/lib/restheart';
import { comRetentativa, proximoCodigo } from '@/lib/sequencial';
import { Denuncia, ObjectId, type IDenuncia } from '@/models';
import type {
  AtualizarDenunciaEntrada,
  CriarDenunciaEntrada,
  ListarDenunciasGestorEntrada,
} from '@/schemas/denuncias';
import type {
  Denuncia as DenunciaApi,
  DenunciaGestor,
  DenunciaResumoGestor,
  SituacaoDenuncia,
} from '@/types/api';

export type DenunciaDto = DenunciaApi;

const PREFIXO_PROTOCOLO = 'REC';
const MENSAGEM_NAO_ENCONTRADA = 'Denúncia não encontrada.';
const ESPERA_BASE_MS = 40;

const esperar = (ms: number) => new Promise<void>((resolver) => setTimeout(resolver, ms));

function idTexto(valor: unknown): string {
  if (valor && typeof valor === 'object' && '$oid' in valor) {
    return String((valor as { $oid: unknown }).$oid).toLowerCase();
  }

  return String(valor).toLowerCase();
}

function paraData(valor: unknown): Date {
  return valor instanceof Date ? valor : new Date(String(valor));
}

function normalizarDenuncia(documento: Documento): IDenuncia {
  const bruta = documento as unknown as IDenuncia;

  return {
    ...bruta,
    _id: idTexto(bruta._id),
    usuarioId: idTexto(bruta.usuarioId),
    historico: (bruta.historico ?? []).map((etapa) => ({
      ...etapa,
      dataHora: paraData(etapa.dataHora),
    })),
  };
}

function objectIdDaSessao(sessao: Sessao): ObjectId {
  try {
    return new ObjectId(sessao.id);
  } catch {
    throw erro('NAO_AUTENTICADO');
  }
}

function dataDeAbertura(d: IDenuncia): number {
  return d.historico[0]?.dataHora.getTime() ?? 0;
}

export async function criarDenuncia(
  sessao: Sessao,
  entrada: CriarDenunciaEntrada,
): Promise<DenunciaDto> {
  if (!ehParticipante(sessao.perfil)) throw erro('PERFIL_NAO_PERMITIDO');

  const usuarioId = objectIdDaSessao(sessao);
  const instante = new Date();
  let tentativa = 0;

  const criada = await comRetentativa(async () => {
    if (tentativa++ > 0) await esperar(Math.random() * ESPERA_BASE_MS * 2 ** tentativa);

    const salto = tentativa > 1 ? Math.floor(Math.random() * 4 ** (tentativa - 1)) : 0;
    const protocolo = await proximoCodigo('denuncias', 'protocolo', PREFIXO_PROTOCOLO, {
      ano: instante.getUTCFullYear(),
      salto,
    });

    return Denuncia.create({
      protocolo,
      usuarioId,
      localizacao: paraGeoPoint(entrada.localizacao),
      fotoUrl: entrada.fotoUrl,
      descricao: entrada.descricao,
      situacao: 'RECEBIDA',
      historico: [{ situacao: 'RECEBIDA', dataHora: instante }],
    });
  });

  return denunciaDto(normalizarDenuncia(criada as unknown as Documento)) as DenunciaDto;
}

export async function listarMinhasDenuncias(sessao: Sessao): Promise<DenunciaDto[]> {
  const usuarioId = objectIdDaSessao(sessao);
  const documentos = await restheart.listarFiltrado('denuncias', { filtro: { usuarioId } });

  return documentos
    .map(normalizarDenuncia)
    .sort((a, b) => dataDeAbertura(b) - dataDeAbertura(a) || b.protocolo.localeCompare(a.protocolo))
    .map((d) => denunciaDto(d) as DenunciaDto);
}

export async function obterDenuncia(sessao: Sessao, protocolo: string): Promise<DenunciaDto> {
  const [documento] = await restheart.listarFiltrado('denuncias', {
    filtro: { protocolo },
    limite: 1,
  });

  if (!documento) throw erro('NAO_ENCONTRADO', MENSAGEM_NAO_ENCONTRADA);

  const denuncia = normalizarDenuncia(documento);
  const ehGestor = sessao.perfil === 'GESTOR';

  if (!ehGestor && idTexto(denuncia.usuarioId) !== sessao.id.toLowerCase()) {
    throw erro('SEM_PERMISSAO', 'Você não tem acesso a esta denúncia.');
  }
  if (!ehGestor) return denunciaDto(denuncia) as DenunciaDto;

  const autor = await restheart.obter('usuarios', idTexto(denuncia.usuarioId));
  const usuarioNome = typeof autor?.nome === 'string' ? autor.nome : undefined;

  return denunciaDto(denuncia, { usuarioNome }) as DenunciaDto;
}

const PROXIMA_SITUACAO: Record<SituacaoDenuncia, SituacaoDenuncia | null> = {
  RECEBIDA: 'ENCAMINHADA_REGIONAL',
  ENCAMINHADA_REGIONAL: 'EQUIPE_DESIGNADA',
  EQUIPE_DESIGNADA: 'RESOLVIDA',
  RESOLVIDA: null,
};

const REGEX_OBJECT_ID = /^[a-f\d]{24}$/i;

async function buscarDenuncia(id: string): Promise<IDenuncia | null> {
  if (!REGEX_OBJECT_ID.test(id)) return null;

  const documento = await restheart.obter('denuncias', id.toLowerCase());

  return documento ? normalizarDenuncia(documento) : null;
}

function dataDeAtualizacao(d: IDenuncia): Date {
  return d.historico.at(-1)?.dataHora ?? new Date(0);
}

function resumoGestor(d: IDenuncia, nomes: ReadonlyMap<string, string>): DenunciaResumoGestor {
  const dto = denunciaDto(d) as DenunciaApi;

  return {
    id: dto.id,
    protocolo: dto.protocolo,
    situacao: dto.situacao,
    descricao: dto.descricao,
    localizacao: dto.localizacao,
    fotoUrl: dto.fotoUrl,
    atualizadoEm: dataDeAtualizacao(d).toISOString(),
    usuarioNome: nomes.get(idTexto(d.usuarioId)) ?? null,
  };
}

export async function listarDenunciasGestor(
  entrada: ListarDenunciasGestorEntrada,
): Promise<PaginaDeResultados<DenunciaResumoGestor>> {
  const { situacao, pagina, limite } = entrada;
  const filtro = situacao ? { situacao } : undefined;

  const [documentos, total] = await Promise.all([
    restheart.listarFiltrado('denuncias', {
      filtro,
      ordenar: { protocolo: -1 },
      pagina,
      limite,
    }),
    restheart.contar('denuncias', filtro),
  ]);

  const denuncias = documentos.map(normalizarDenuncia);
  const idsAutores = [...new Set(denuncias.map((d) => idTexto(d.usuarioId)))].filter((id) =>
    REGEX_OBJECT_ID.test(id),
  );
  const autores = idsAutores.length
    ? await restheart.listarFiltrado('usuarios', {
        filtro: { _id: { $in: idsAutores.map((id) => new ObjectId(id)) } },
        projecao: { nome: 1 },
      })
    : [];
  const nomes = new Map(autores.map((a) => [idTexto(a._id), String(a.nome)]));

  return paginar(
    denuncias.map((d) => resumoGestor(d, nomes)),
    total,
    { pagina, limite },
  );
}

async function paraDenunciaGestor(denuncia: IDenuncia): Promise<DenunciaGestor> {
  const autor = await restheart.obter('usuarios', idTexto(denuncia.usuarioId));

  return {
    ...(denunciaDto(denuncia) as DenunciaApi),
    usuarioNome: typeof autor?.nome === 'string' ? autor.nome : null,
  };
}

export async function obterDenunciaGestor(id: string): Promise<DenunciaGestor> {
  const denuncia = await buscarDenuncia(id);

  if (!denuncia) throw erro('NAO_ENCONTRADO', MENSAGEM_NAO_ENCONTRADA);

  return paraDenunciaGestor(denuncia);
}

export async function atualizarDenuncia(
  id: string,
  { situacao, fotoUrl }: AtualizarDenunciaEntrada,
  sessao: Sessao,
): Promise<DenunciaGestor> {
  if (sessao.perfil !== 'GESTOR') throw erro('PERFIL_NAO_PERMITIDO');

  const atual = await buscarDenuncia(id);

  if (!atual) throw erro('NAO_ENCONTRADO', MENSAGEM_NAO_ENCONTRADA);

  if (situacao !== PROXIMA_SITUACAO[atual.situacao]) {
    throw erro(
      'TRANSICAO_INVALIDA',
      `Não é possível mudar a denúncia de ${atual.situacao} para ${situacao}.`,
    );
  }
  if (situacao === 'RESOLVIDA' && !fotoUrl) {
    throw erro('FOTO_OBRIGATORIA', 'Envie a foto que comprova a resolução da denúncia.');
  }

  const { modificados } = await restheart.atualizarCondicional(
    'denuncias',
    { _id: new ObjectId(id), situacao: atual.situacao },
    {
      $set: { situacao },
      $push: { historico: { situacao, dataHora: new Date(), ...(fotoUrl ? { fotoUrl } : {}) } },
    },
  );
  const depois = await buscarDenuncia(id);

  if (!depois) throw erro('NAO_ENCONTRADO', MENSAGEM_NAO_ENCONTRADA);
  if (modificados !== 1) {
    throw erro('TRANSICAO_INVALIDA', 'Esta denúncia foi atualizada por outro gestor. Recarregue.');
  }

  return paraDenunciaGestor(depois);
}
