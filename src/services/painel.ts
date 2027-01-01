// src/services/painel.ts
import { GRAMAS_POR_KG, gramasParaKg } from '@/lib/pesos';
import { PARTICIPANTES } from '@/lib/perfis';
import { restheart, type Documento, type OpcoesListagem } from '@/lib/restheart';
import { painelSchema, type Painel } from '@/schemas/painel';

const TTL_CACHE_MS = 60_000;

const TAMANHO_PAGINA = 1000;

let cache: { dados: Painel; expiraEm: number } | null = null;
let consultaEmAndamento: Promise<Painel> | null = null;

export function limparCachePainel(): void {
  cache = null;
}

type OpcoesPercurso = Pick<OpcoesListagem, 'filtro' | 'projecao'>;

export async function percorrerColecao(
  colecao: string,
  opcoes: OpcoesPercurso,
  visitar: (documento: Documento) => void,
  tamanhoPagina = TAMANHO_PAGINA,
): Promise<void> {
  for (let pagina = 1; ; pagina++) {
    const lote = await restheart.listarFiltrado(colecao, {
      ...opcoes,
      ordenar: { _id: 1 },
      limite: tamanhoPagina,
      pagina,
    });

    lote.forEach(visitar);
    if (lote.length < tamanhoPagina) return;
  }
}

function gramasDe(pesoKg: unknown): number {
  return typeof pesoKg === 'number' && Number.isFinite(pesoKg)
    ? Math.round(pesoKg * GRAMAS_POR_KG)
    : 0;
}

function somaDosItens(itens: unknown, campo: string): number {
  if (!Array.isArray(itens)) return 0;

  return itens.reduce<number>(
    (total, item) => total + gramasDe((item as Record<string, unknown> | null)?.[campo]),
    0,
  );
}

async function gramasDescartadasPorPerfil(): Promise<{ CIDADAO: number; CATADOR: number }> {
  const perfis = new Map<string, string>();

  await percorrerColecao(
    'usuarios',
    { filtro: { perfil: { $in: [...PARTICIPANTES] } }, projecao: { perfil: 1 } },
    (usuario) => perfis.set(String(usuario._id), String(usuario.perfil)),
  );

  const gramas = { CIDADAO: 0, CATADOR: 0 };

  await percorrerColecao(
    'descartes',
    { filtro: { situacao: 'REALIZADO' }, projecao: { usuarioId: 1, itens: 1 } },
    (descarte) => {
      const perfil = perfis.get(String(descarte.usuarioId));

      if (perfil === 'CIDADAO' || perfil === 'CATADOR') {
        gramas[perfil] += somaDosItens(descarte.itens, 'pesoKg');
      }
    },
  );

  return gramas;
}

async function gramasRecolhidas(): Promise<number> {
  let gramas = 0;

  await percorrerColecao(
    'recolhimentos',
    { filtro: { situacao: 'REALIZADO' }, projecao: { pesoTotalKg: 1 } },
    (recolhimento) => {
      gramas += gramasDe(recolhimento.pesoTotalKg);
    },
  );

  return gramas;
}

async function consultarPainel(): Promise<Painel> {
  const [pontosAtivos, denunciasResolvidas, descartes, recolhimentos] = await Promise.all([
    restheart.contar('pontosColeta', { situacao: 'ATIVO' }),
    restheart.contar('denuncias', { situacao: 'RESOLVIDA' }),
    gramasDescartadasPorPerfil(),
    gramasRecolhidas(),
  ]);

  const dados = painelSchema.parse({
    pontosAtivos,
    denunciasResolvidas,
    descartes: {
      totalKg: gramasParaKg(descartes.CIDADAO + descartes.CATADOR),
      porPerfil: {
        CIDADAO: gramasParaKg(descartes.CIDADAO),
        CATADOR: gramasParaKg(descartes.CATADOR),
      },
    },
    recolhimentos: { totalKg: gramasParaKg(recolhimentos) },
    atualizadoEm: new Date().toISOString(),
  });

  cache = { dados, expiraEm: Date.now() + TTL_CACHE_MS };

  return dados;
}

export async function obterPainel(): Promise<Painel> {
  if (cache && Date.now() < cache.expiraEm) return cache.dados;

  consultaEmAndamento ??= consultarPainel();

  try {
    return await consultaEmAndamento;
  } finally {
    consultaEmAndamento = null;
  }
}
